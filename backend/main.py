"""
French Velvet Lead Finder — Backend API
"""

import csv
import io
import logging
import os
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from fastapi import FastAPI, Depends, HTTPException, Query, BackgroundTasks, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import func, or_, Integer as Integer_

from database import engine, Base, get_db
from models import Lead, EmailTemplate, ScrapeJob
from schemas import (
    LeadCreate, LeadUpdate, LeadResponse, DashboardStats, CityBreakdown,
    EmailTemplateCreate, EmailTemplateUpdate, EmailTemplateResponse,
    GeneratedEmail, ScrapeRequest, ScrapeJobResponse,
)
from seed_data import get_seed_data, DEFAULT_EMAIL_TEMPLATE
from scraper import TARGET_CITIES, discover_restaurants

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="French Velvet Lead Finder",
    description="Sales prospecting tool for French Velvet whisky — find restaurants with creme brulee",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Startup: Seed Database ────────────────────────────────────────────────────

@app.on_event("startup")
def seed_database():
    db = next(get_db())
    try:
        # Only seed if empty
        count = db.query(Lead).count()
        if count == 0:
            logger.info("Seeding database with mock data...")
            for data in get_seed_data():
                lead = Lead(**data)
                db.add(lead)
            db.commit()
            logger.info(f"Seeded {len(get_seed_data())} mock leads")

        # Seed default email template
        template_count = db.query(EmailTemplate).count()
        if template_count == 0:
            template = EmailTemplate(**DEFAULT_EMAIL_TEMPLATE)
            db.add(template)
            db.commit()
            logger.info("Seeded default email template")
    finally:
        db.close()


# ─── Dashboard Stats ────────────────────────────────────────────────────────────

@app.get("/api/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)):
    total = db.query(Lead).count()
    with_email = db.query(Lead).filter(Lead.email.isnot(None), Lead.email != "").count()
    with_brulee = db.query(Lead).filter(Lead.has_creme_brulee == "confirmed").count()

    # By city
    city_counts = (
        db.query(Lead.city, func.count(Lead.id))
        .group_by(Lead.city)
        .all()
    )
    leads_by_city = {city: count for city, count in city_counts}

    # By status
    status_counts = (
        db.query(Lead.lead_status, func.count(Lead.id))
        .group_by(Lead.lead_status)
        .all()
    )
    leads_by_status = {status: count for status, count in status_counts}

    # By outreach
    outreach_counts = (
        db.query(Lead.outreach_status, func.count(Lead.id))
        .group_by(Lead.outreach_status)
        .all()
    )
    leads_by_outreach = {status: count for status, count in outreach_counts}

    # By state
    state_counts = (
        db.query(Lead.state, func.count(Lead.id))
        .group_by(Lead.state)
        .all()
    )
    leads_by_state = {state: count for state, count in state_counts}

    return DashboardStats(
        total_leads=total,
        leads_with_email=with_email,
        leads_with_creme_brulee=with_brulee,
        leads_by_city=leads_by_city,
        leads_by_status=leads_by_status,
        leads_by_outreach=leads_by_outreach,
        leads_by_state=leads_by_state,
    )


@app.get("/api/dashboard/cities", response_model=List[CityBreakdown])
def get_city_breakdown(db: Session = Depends(get_db)):
    results = []
    all_cities = db.query(Lead.city, Lead.state).distinct().all()
    for city, state in all_cities:
        total = db.query(Lead).filter(Lead.city == city).count()
        brulee = db.query(Lead).filter(
            Lead.city == city, Lead.has_creme_brulee == "confirmed"
        ).count()
        email = db.query(Lead).filter(
            Lead.city == city, Lead.email.isnot(None), Lead.email != ""
        ).count()
        avg_rating = db.query(func.avg(Lead.google_rating)).filter(
            Lead.city == city
        ).scalar()

        results.append(CityBreakdown(
            city=city,
            state=state,
            total_leads=total,
            with_creme_brulee=brulee,
            with_email=email,
            avg_rating=round(avg_rating, 1) if avg_rating else None,
        ))

    return sorted(results, key=lambda x: x.total_leads, reverse=True)


# ─── Leads CRUD ─────────────────────────────────────────────────────────────────

@app.get("/api/leads", response_model=List[LeadResponse])
def get_leads(
    city: Optional[str] = None,
    state: Optional[str] = None,
    price_range: Optional[str] = None,
    min_rating: Optional[float] = None,
    has_email: Optional[bool] = None,
    has_creme_brulee: Optional[str] = None,
    lead_status: Optional[str] = None,
    outreach_status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: Optional[str] = "restaurant_name",
    sort_order: Optional[str] = "asc",
    skip: int = 0,
    limit: int = 500,
    db: Session = Depends(get_db),
):
    query = db.query(Lead)

    if city:
        query = query.filter(Lead.city == city)
    if state:
        query = query.filter(Lead.state == state)
    if price_range:
        query = query.filter(Lead.price_range == price_range)
    if min_rating is not None:
        query = query.filter(
            or_(Lead.google_rating >= min_rating, Lead.yelp_rating >= min_rating)
        )
    if has_email is not None:
        if has_email:
            query = query.filter(Lead.email.isnot(None), Lead.email != "")
        else:
            query = query.filter(or_(Lead.email.is_(None), Lead.email == ""))
    if has_creme_brulee:
        query = query.filter(Lead.has_creme_brulee == has_creme_brulee)
    if lead_status:
        query = query.filter(Lead.lead_status == lead_status)
    if outreach_status:
        query = query.filter(Lead.outreach_status == outreach_status)
    if search:
        query = query.filter(
            or_(
                Lead.restaurant_name.ilike(f"%{search}%"),
                Lead.city.ilike(f"%{search}%"),
                Lead.address.ilike(f"%{search}%"),
            )
        )

    # Sorting
    sort_column = getattr(Lead, sort_by, Lead.restaurant_name)
    if sort_order == "desc":
        query = query.order_by(sort_column.desc())
    else:
        query = query.order_by(sort_column.asc())

    return query.offset(skip).limit(limit).all()


@app.get("/api/leads/{lead_id}", response_model=LeadResponse)
def get_lead(lead_id: int, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@app.post("/api/leads", response_model=LeadResponse)
def create_lead(lead_data: LeadCreate, db: Session = Depends(get_db)):
    lead = Lead(**lead_data.model_dump())
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return lead


@app.patch("/api/leads/{lead_id}", response_model=LeadResponse)
def update_lead(lead_id: int, lead_data: LeadUpdate, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    update_data = lead_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(lead, field, value)

    db.commit()
    db.refresh(lead)
    return lead


@app.delete("/api/leads/{lead_id}")
def delete_lead(lead_id: int, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    db.delete(lead)
    db.commit()
    return {"message": "Lead deleted"}


# ─── Email Templates ────────────────────────────────────────────────────────────

@app.get("/api/templates", response_model=List[EmailTemplateResponse])
def get_templates(db: Session = Depends(get_db)):
    return db.query(EmailTemplate).all()


@app.get("/api/templates/{template_id}", response_model=EmailTemplateResponse)
def get_template(template_id: int, db: Session = Depends(get_db)):
    template = db.query(EmailTemplate).filter(EmailTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template


@app.post("/api/templates", response_model=EmailTemplateResponse)
def create_template(data: EmailTemplateCreate, db: Session = Depends(get_db)):
    template = EmailTemplate(**data.model_dump())
    db.add(template)
    db.commit()
    db.refresh(template)
    return template


@app.patch("/api/templates/{template_id}", response_model=EmailTemplateResponse)
def update_template(template_id: int, data: EmailTemplateUpdate, db: Session = Depends(get_db)):
    template = db.query(EmailTemplate).filter(EmailTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(template, field, value)

    db.commit()
    db.refresh(template)
    return template


# ─── Email Generation ───────────────────────────────────────────────────────────

@app.post("/api/leads/{lead_id}/generate-email", response_model=GeneratedEmail)
def generate_email(lead_id: int, template_id: Optional[int] = None, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    if template_id:
        template = db.query(EmailTemplate).filter(EmailTemplate.id == template_id).first()
    else:
        template = db.query(EmailTemplate).filter(EmailTemplate.is_default == True).first()

    if not template:
        raise HTTPException(status_code=404, detail="No email template found")

    # Replace placeholders
    subject = template.subject.replace("{restaurant_name}", lead.restaurant_name)
    subject = subject.replace("{city}", lead.city)

    body = template.body.replace("{restaurant_name}", lead.restaurant_name)
    body = body.replace("{city}", lead.city)
    body = body.replace("{state}", lead.state)

    # Save the generated email to the lead
    lead.outreach_email_body = body
    db.commit()

    return GeneratedEmail(
        lead_id=lead.id,
        restaurant_name=lead.restaurant_name,
        city=lead.city,
        subject=subject,
        body=body,
    )


@app.post("/api/leads/generate-emails-bulk")
def generate_emails_bulk(
    lead_ids: Optional[List[int]] = None,
    template_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    if template_id:
        template = db.query(EmailTemplate).filter(EmailTemplate.id == template_id).first()
    else:
        template = db.query(EmailTemplate).filter(EmailTemplate.is_default == True).first()

    if not template:
        raise HTTPException(status_code=404, detail="No email template found")

    query = db.query(Lead)
    if lead_ids:
        query = query.filter(Lead.id.in_(lead_ids))
    else:
        query = query.filter(Lead.email.isnot(None), Lead.email != "")

    leads = query.all()
    generated = []

    for lead in leads:
        subject = template.subject.replace("{restaurant_name}", lead.restaurant_name)
        subject = subject.replace("{city}", lead.city)
        body = template.body.replace("{restaurant_name}", lead.restaurant_name)
        body = body.replace("{city}", lead.city)
        body = body.replace("{state}", lead.state)
        lead.outreach_email_body = body
        generated.append({
            "lead_id": lead.id,
            "restaurant_name": lead.restaurant_name,
            "subject": subject,
        })

    db.commit()
    return {"generated": len(generated), "emails": generated}


# ─── Data Export ────────────────────────────────────────────────────────────────

@app.get("/api/export/leads")
def export_leads_csv(
    city: Optional[str] = None,
    state: Optional[str] = None,
    has_creme_brulee: Optional[str] = None,
    has_email: Optional[bool] = None,
    lead_status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Lead)
    if city:
        query = query.filter(Lead.city == city)
    if state:
        query = query.filter(Lead.state == state)
    if has_creme_brulee:
        query = query.filter(Lead.has_creme_brulee == has_creme_brulee)
    if has_email:
        query = query.filter(Lead.email.isnot(None), Lead.email != "")
    if lead_status:
        query = query.filter(Lead.lead_status == lead_status)

    leads = query.all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Restaurant Name", "Address", "City", "State", "Zip Code",
        "Phone", "Email", "Website", "Menu URL", "Price Range",
        "Google Rating", "Yelp Rating", "Has Creme Brulee",
        "Creme Brulee Price", "Lead Status", "Outreach Status",
    ])

    for lead in leads:
        writer.writerow([
            lead.restaurant_name, lead.address, lead.city, lead.state,
            lead.zip_code, lead.phone, lead.email, lead.website,
            lead.menu_url, lead.price_range, lead.google_rating,
            lead.yelp_rating, lead.has_creme_brulee, lead.creme_brulee_price,
            lead.lead_status, lead.outreach_status,
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=french_velvet_leads.csv"},
    )


@app.get("/api/export/emails")
def export_email_list(
    city: Optional[str] = None,
    has_creme_brulee: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Lead).filter(Lead.email.isnot(None), Lead.email != "")
    if city:
        query = query.filter(Lead.city == city)
    if has_creme_brulee:
        query = query.filter(Lead.has_creme_brulee == has_creme_brulee)

    leads = query.all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Restaurant Name", "Email", "City", "State"])

    for lead in leads:
        writer.writerow([lead.restaurant_name, lead.email, lead.city, lead.state])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=french_velvet_email_list.csv"},
    )


# ─── Scraping ───────────────────────────────────────────────────────────────────

def run_scrape_job(job_id: int, city: str, state: str):
    """Background task to scrape a city."""
    db = next(get_db())
    try:
        job = db.query(ScrapeJob).filter(ScrapeJob.id == job_id).first()
        job.status = "running"
        job.started_at = datetime.utcnow()
        db.commit()

        leads = discover_restaurants(city, state, check_menus=True)

        for lead_data in leads:
            # Check if already exists
            existing = db.query(Lead).filter(
                Lead.restaurant_name == lead_data["restaurant_name"],
                Lead.city == city,
            ).first()

            if existing:
                # Update with new data
                for field, value in lead_data.items():
                    if value and not getattr(existing, field, None):
                        setattr(existing, field, value)
                existing.is_mock = False
            else:
                lead = Lead(**lead_data, is_mock=False)
                db.add(lead)

        job.status = "completed"
        job.total_found = len(leads)
        job.with_creme_brulee = sum(
            1 for l in leads if l.get("has_creme_brulee") == "confirmed"
        )
        job.completed_at = datetime.utcnow()
        db.commit()

    except Exception as e:
        job = db.query(ScrapeJob).filter(ScrapeJob.id == job_id).first()
        if job:
            job.status = "failed"
            job.error_message = str(e)
            job.completed_at = datetime.utcnow()
            db.commit()
        logger.error(f"Scrape job failed for {city}, {state}: {e}")
    finally:
        db.close()


@app.post("/api/scrape", response_model=List[ScrapeJobResponse])
def start_scrape(request: ScrapeRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    target = TARGET_CITIES
    if request.cities:
        target = [c for c in TARGET_CITIES if c["city"] in request.cities]

    jobs = []
    for city_info in target:
        job = ScrapeJob(city=city_info["city"], state=city_info["state"], status="pending")
        db.add(job)
        db.commit()
        db.refresh(job)
        background_tasks.add_task(run_scrape_job, job.id, city_info["city"], city_info["state"])
        jobs.append(job)

    return jobs


@app.get("/api/scrape/jobs", response_model=List[ScrapeJobResponse])
def get_scrape_jobs(db: Session = Depends(get_db)):
    return db.query(ScrapeJob).order_by(ScrapeJob.created_at.desc()).limit(50).all()


@app.get("/api/scrape/cities")
def get_target_cities():
    return TARGET_CITIES


# ─── Health Check ───────────────────────────────────────────────────────────────

@app.get("/api/health")
def health_check():
    return {"status": "healthy", "app": "French Velvet Lead Finder"}


# ─── Serve Frontend (production build) ────────────────────────────────────────

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"

if FRONTEND_DIR.exists():
    # Serve static assets (JS, CSS, images)
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIR / "assets")), name="static-assets")

    # Serve any other static files at root (favicon, etc.)
    @app.get("/{full_path:path}")
    async def serve_frontend(request: Request, full_path: str):
        # Try to serve the exact file first
        file_path = FRONTEND_DIR / full_path
        if full_path and file_path.exists() and file_path.is_file():
            return FileResponse(str(file_path))
        # Fall back to index.html for client-side routing
        return FileResponse(str(FRONTEND_DIR / "index.html"))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class LeadBase(BaseModel):
    restaurant_name: str
    address: Optional[str] = None
    city: str
    state: str
    zip_code: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    menu_url: Optional[str] = None
    price_range: Optional[str] = None
    google_rating: Optional[float] = None
    yelp_rating: Optional[float] = None
    cuisine_type: Optional[str] = "Restaurant"
    has_creme_brulee: Optional[str] = "unknown"
    creme_brulee_price: Optional[str] = None
    lead_status: Optional[str] = "not_contacted"
    outreach_status: Optional[str] = "not_sent"
    outreach_email_body: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    source: Optional[str] = None
    is_mock: Optional[bool] = False
    notes: Optional[str] = None


class LeadCreate(LeadBase):
    pass


class LeadUpdate(BaseModel):
    restaurant_name: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    menu_url: Optional[str] = None
    price_range: Optional[str] = None
    google_rating: Optional[float] = None
    yelp_rating: Optional[float] = None
    has_creme_brulee: Optional[str] = None
    lead_status: Optional[str] = None
    outreach_status: Optional[str] = None
    outreach_email_body: Optional[str] = None
    notes: Optional[str] = None


class LeadResponse(LeadBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class EmailTemplateBase(BaseModel):
    name: str
    subject: str
    body: str
    is_default: Optional[bool] = False


class EmailTemplateCreate(EmailTemplateBase):
    pass


class EmailTemplateUpdate(BaseModel):
    name: Optional[str] = None
    subject: Optional[str] = None
    body: Optional[str] = None
    is_default: Optional[bool] = None


class EmailTemplateResponse(EmailTemplateBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class GeneratedEmail(BaseModel):
    lead_id: int
    restaurant_name: str
    city: str
    subject: str
    body: str


class DashboardStats(BaseModel):
    total_leads: int
    leads_with_email: int
    leads_with_creme_brulee: int
    leads_by_city: dict
    leads_by_status: dict
    leads_by_outreach: dict
    leads_by_state: dict


class CityBreakdown(BaseModel):
    city: str
    state: str
    total_leads: int
    with_creme_brulee: int
    with_email: int
    avg_rating: Optional[float] = None


class ScrapeRequest(BaseModel):
    cities: Optional[List[str]] = None  # If None, scrape all target cities


class ScrapeJobResponse(BaseModel):
    id: int
    city: str
    state: str
    status: str
    total_found: int
    with_creme_brulee: int
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

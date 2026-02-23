from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, Enum as SqlEnum
from sqlalchemy.sql import func
from database import Base
import enum


class LeadStatus(str, enum.Enum):
    NOT_CONTACTED = "not_contacted"
    CONTACTED = "contacted"
    REPLIED = "replied"
    MEETING_BOOKED = "meeting_booked"
    CONVERTED = "converted"


class CremeBruleeStatus(str, enum.Enum):
    CONFIRMED = "confirmed"
    LIKELY = "likely"
    UNKNOWN = "unknown"


class OutreachStatus(str, enum.Enum):
    NOT_SENT = "not_sent"
    SENT = "sent"
    REPLIED = "replied"
    MEETING_BOOKED = "meeting_booked"
    CONVERTED = "converted"


class Lead(Base):
    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, index=True)
    restaurant_name = Column(String(255), nullable=False)
    address = Column(String(500))
    city = Column(String(100), nullable=False)
    state = Column(String(50), nullable=False)
    zip_code = Column(String(20))
    phone = Column(String(50))
    email = Column(String(255))
    website = Column(String(500))
    menu_url = Column(String(500))
    price_range = Column(String(10))  # $, $$, $$$, $$$$
    google_rating = Column(Float)
    yelp_rating = Column(Float)
    cuisine_type = Column(String(100), default="Restaurant")
    has_creme_brulee = Column(String(20), default="unknown")  # confirmed, likely, unknown
    creme_brulee_price = Column(String(20))
    lead_status = Column(String(30), default="not_contacted")
    outreach_status = Column(String(30), default="not_sent")
    outreach_email_body = Column(Text)
    latitude = Column(Float)
    longitude = Column(Float)
    source = Column(String(50))  # google, yelp, osm, scraped
    is_mock = Column(Boolean, default=False)
    notes = Column(Text)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())


class EmailTemplate(Base):
    __tablename__ = "email_templates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    subject = Column(String(500), nullable=False)
    body = Column(Text, nullable=False)
    is_default = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())


class ScrapeJob(Base):
    __tablename__ = "scrape_jobs"

    id = Column(Integer, primary_key=True, index=True)
    city = Column(String(100), nullable=False)
    state = Column(String(50), nullable=False)
    status = Column(String(20), default="pending")  # pending, running, completed, failed
    total_found = Column(Integer, default=0)
    with_creme_brulee = Column(Integer, default=0)
    error_message = Column(Text)
    started_at = Column(DateTime)
    completed_at = Column(DateTime)
    created_at = Column(DateTime, server_default=func.now())

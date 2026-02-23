# French Velvet Lead Finder

A full-stack sales prospecting tool for French Velvet, a premium flavored whisky brand. Finds steakhouses across target US cities that serve creme brulee for pitching a signature dessert-whisky pairing.

## Quick Start

### Prerequisites
- **Python 3.9+** with pip
- **Node.js 18+** with npm

### Backend

```bash
cd backend
pip install -r requirements.txt
python main.py
```

The API runs at `http://localhost:8000`. On first start, it auto-seeds the database with ~55 mock steakhouse leads across 10 cities.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173` with API requests proxied to the backend.

## Features

- **Dashboard** — KPI cards, lead funnel, state/city breakdowns
- **Leads Table** — Sortable, filterable, expandable rows with full restaurant details
- **Map View** — Interactive Leaflet map with color-coded pins by lead status
- **Email Outreach** — Template editor, personalized email generation, one-click copy
- **Data Export** — CSV export for leads and email lists with filters

## API Keys (Optional)

The app works immediately with seeded mock data. To scrape real restaurant data, add API keys in `backend/.env`:

- **Google Places API** — free $200/month credit
- **Yelp Fusion API** — free 500 calls/day

## Tech Stack

- **Frontend:** React 18 + Tailwind CSS + Vite + Leaflet + Lucide Icons
- **Backend:** Python FastAPI + SQLAlchemy + SQLite
- **Scraping:** BeautifulSoup + requests (Google Places API, Yelp API, OpenStreetMap)

## Target Cities

Texas: Houston, Dallas, San Antonio, Austin
Midwest: Chicago, Kansas City, Indianapolis, Minneapolis
Florida: Miami, Fort Lauderdale

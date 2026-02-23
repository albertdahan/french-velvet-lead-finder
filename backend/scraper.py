"""
Restaurant discovery and menu scraping engine.
Supports: Google Places API, Yelp Fusion API, OpenStreetMap/Overpass, and web scraping.
"""

import os
import re
import time
import logging
import requests
from bs4 import BeautifulSoup
from typing import List, Dict, Optional, Tuple
from urllib.parse import quote_plus

logger = logging.getLogger(__name__)

# Target cities
TARGET_CITIES = [
    # Texas
    {"city": "Houston", "state": "TX"},
    {"city": "Dallas", "state": "TX"},
    {"city": "San Antonio", "state": "TX"},
    {"city": "Austin", "state": "TX"},
    # Illinois
    {"city": "Chicago", "state": "IL"},
    # Missouri
    {"city": "Kansas City", "state": "MO"},
    # Indiana
    {"city": "Indianapolis", "state": "IN"},
    # Minnesota
    {"city": "Minneapolis", "state": "MN"},
    # Florida — South
    {"city": "Miami", "state": "FL"},
    {"city": "Fort Lauderdale", "state": "FL"},
    {"city": "West Palm Beach", "state": "FL"},
    {"city": "Boca Raton", "state": "FL"},
    {"city": "Naples", "state": "FL"},
    {"city": "Key West", "state": "FL"},
    # Florida — Central & North
    {"city": "Orlando", "state": "FL"},
    {"city": "Tampa", "state": "FL"},
    {"city": "St. Petersburg", "state": "FL"},
    {"city": "Jacksonville", "state": "FL"},
]

# Search for any menu item containing "brûlée" (and spelling variants)
BRULEE_REGEX = re.compile(r"br[uû]l[eé]e?", re.IGNORECASE)

# Headers for web scraping
SCRAPE_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
}


def check_creme_brulee(text: str) -> Tuple[str, Optional[str]]:
    """Check if text contains 'brûlée' (any spelling). Returns (status, price)."""
    if not text:
        return "unknown", None

    match = BRULEE_REGEX.search(text)
    if match:
        # Try to find a price near the match
        price = None
        price_match = re.search(
            r"\$\s*(\d+(?:\.\d{2})?)",
            text[max(0, match.start() - 50) : match.end() + 50],
        )
        if price_match:
            price = f"${price_match.group(1)}"
        return "confirmed", price

    return "unknown", None


class GooglePlacesScraper:
    """Discover restaurants using Google Places API (New)."""

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("GOOGLE_PLACES_API_KEY")
        self.base_url = "https://places.googleapis.com/v1/places"

    # Multiple targeted queries to maximize creme brulee-related results
    SEARCH_QUERIES = [
        "creme brulee restaurant in {city}, {state}",
        "creme brulee dessert restaurant {city} {state}",
        "French restaurant creme brulee {city} {state}",
        "fine dining creme brulee {city} {state}",
        "bistro creme brulee {city} {state}",
        "restaurant brulee dessert menu {city} {state}",
    ]

    def search_restaurants(self, city: str, state: str) -> List[Dict]:
        if not self.api_key:
            logger.warning("Google Places API key not set, skipping")
            return []

        results = []
        seen_place_ids = set()

        for query_template in self.SEARCH_QUERIES:
            query = query_template.format(city=city, state=state)
            try:
                url = f"{self.base_url}:searchText"
                headers = {
                    "Content-Type": "application/json",
                    "X-Goog-Api-Key": self.api_key,
                    "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.rating,places.priceLevel,places.location,places.id,places.nationalPhoneNumber,places.websiteUri",
                }
                body = {
                    "textQuery": query,
                    "includedType": "restaurant",
                    "maxResultCount": 20,
                }
                response = requests.post(url, json=body, headers=headers, timeout=15)
                data = response.json()

                if "error" in data:
                    logger.warning(f"Google Places API error for query '{query}': {data['error'].get('message', 'Unknown error')}")
                    continue

                price_map = {
                    "PRICE_LEVEL_FREE": "$",
                    "PRICE_LEVEL_INEXPENSIVE": "$",
                    "PRICE_LEVEL_MODERATE": "$$",
                    "PRICE_LEVEL_EXPENSIVE": "$$$",
                    "PRICE_LEVEL_VERY_EXPENSIVE": "$$$$",
                }

                for place in data.get("places", []):
                    place_id = place.get("id", "")
                    if place_id in seen_place_ids:
                        continue
                    seen_place_ids.add(place_id)

                    location = place.get("location", {})
                    lead = {
                        "restaurant_name": place.get("displayName", {}).get("text", ""),
                        "address": place.get("formattedAddress", ""),
                        "city": city,
                        "state": state,
                        "google_rating": place.get("rating"),
                        "price_range": price_map.get(place.get("priceLevel", ""), "$$"),
                        "latitude": location.get("latitude"),
                        "longitude": location.get("longitude"),
                        "phone": place.get("nationalPhoneNumber"),
                        "website": place.get("websiteUri"),
                        "source": "google",
                    }
                    results.append(lead)

                time.sleep(0.3)  # Rate limiting between queries

            except Exception as e:
                logger.error(f"Google Places search error for '{query}': {e}")

        logger.info(f"  Google Places: {len(results)} unique results across {len(self.SEARCH_QUERIES)} queries")
        return results


class YelpScraper:
    """Discover restaurants using Yelp Fusion API (free tier: 500 calls/day)."""

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("YELP_API_KEY")
        self.base_url = "https://api.yelp.com/v3"

    def search_restaurants(self, city: str, state: str) -> List[Dict]:
        if not self.api_key:
            logger.warning("Yelp API key not set, skipping")
            return []

        results = []
        try:
            url = f"{self.base_url}/businesses/search"
            headers = {"Authorization": f"Bearer {self.api_key}"}
            params = {
                "term": "restaurant creme brulee",
                "location": f"{city}, {state}",
                "categories": "restaurants,french,italian,newamerican,bistros,finedining",
                "limit": 50,
                "sort_by": "rating",
            }
            response = requests.get(url, headers=headers, params=params, timeout=10)
            data = response.json()

            for biz in data.get("businesses", []):
                location = biz.get("location", {})
                lead = {
                    "restaurant_name": biz.get("name", ""),
                    "address": ", ".join(
                        filter(None, location.get("display_address", []))
                    ),
                    "city": city,
                    "state": state,
                    "zip_code": location.get("zip_code"),
                    "phone": biz.get("display_phone"),
                    "yelp_rating": biz.get("rating"),
                    "price_range": biz.get("price", "$$"),
                    "latitude": biz.get("coordinates", {}).get("latitude"),
                    "longitude": biz.get("coordinates", {}).get("longitude"),
                    "source": "yelp",
                }
                results.append(lead)
                time.sleep(0.1)

        except Exception as e:
            logger.error(f"Yelp search error for {city}: {e}")

        return results


class OverpassScraper:
    """Discover restaurants using OpenStreetMap Overpass API (free, no key needed)."""

    def __init__(self):
        self.base_url = "https://overpass-api.de/api/interpreter"

    def search_restaurants(self, city: str, state: str) -> List[Dict]:
        results = []
        query = f"""
        [out:json][timeout:25];
        area["name"="{city}"]["admin_level"~"[5-8]"]->.city;
        (
          node["amenity"="restaurant"]["cuisine"~"french|italian|american|fine_dining|steak"](area.city);
          way["amenity"="restaurant"]["cuisine"~"french|italian|american|fine_dining|steak"](area.city);
        );
        out body;
        """

        try:
            response = requests.post(
                self.base_url, data={"data": query}, timeout=30
            )
            data = response.json()

            for element in data.get("elements", []):
                tags = element.get("tags", {})
                lead = {
                    "restaurant_name": tags.get("name", "Unknown"),
                    "address": f"{tags.get('addr:housenumber', '')} {tags.get('addr:street', '')}, {city}, {state}".strip(
                        ", "
                    ),
                    "city": city,
                    "state": state,
                    "zip_code": tags.get("addr:postcode"),
                    "phone": tags.get("phone"),
                    "website": tags.get("website"),
                    "latitude": element.get("lat"),
                    "longitude": element.get("lon"),
                    "source": "osm",
                }
                if lead["restaurant_name"] != "Unknown":
                    results.append(lead)

        except Exception as e:
            logger.error(f"Overpass search error for {city}: {e}")

        return results


class MenuScraper:
    """Scrape restaurant menus from their websites to find creme brulee."""

    def scrape_menu(self, website_url: str) -> Tuple[str, Optional[str]]:
        """Attempt to scrape a restaurant's menu and check for creme brulee."""
        if not website_url:
            return "unknown", None

        try:
            response = requests.get(
                website_url, headers=SCRAPE_HEADERS, timeout=10, allow_redirects=True
            )
            soup = BeautifulSoup(response.text, "html.parser")

            # Look for menu links
            menu_links = []
            for a in soup.find_all("a", href=True):
                text = a.get_text(strip=True).lower()
                href = a["href"]
                if any(
                    word in text for word in ["menu", "dinner", "dessert", "food"]
                ):
                    if href.startswith("/"):
                        href = website_url.rstrip("/") + href
                    menu_links.append(href)

            # Check main page first
            page_text = soup.get_text(" ", strip=True)
            status, price = check_creme_brulee(page_text)
            if status == "confirmed":
                return status, price

            # Check menu pages
            for menu_url in menu_links[:3]:  # Limit to 3 menu pages
                try:
                    time.sleep(1)  # Be respectful
                    resp = requests.get(
                        menu_url, headers=SCRAPE_HEADERS, timeout=10
                    )
                    menu_soup = BeautifulSoup(resp.text, "html.parser")
                    menu_text = menu_soup.get_text(" ", strip=True)
                    status, price = check_creme_brulee(menu_text)
                    if status in ("confirmed", "likely"):
                        return status, price
                except Exception:
                    continue

        except Exception as e:
            logger.debug(f"Menu scrape error for {website_url}: {e}")

        return "unknown", None


def deduplicate_leads(leads: List[Dict]) -> List[Dict]:
    """Remove duplicate restaurants based on name similarity and location."""
    seen = {}
    unique = []

    for lead in leads:
        name_key = re.sub(r"[^a-z0-9]", "", lead["restaurant_name"].lower())
        city_key = lead["city"].lower()
        key = f"{name_key}_{city_key}"

        if key not in seen:
            seen[key] = lead
            unique.append(lead)
        else:
            # Merge data from duplicate — prefer non-None values
            existing = seen[key]
            for field, value in lead.items():
                if value and not existing.get(field):
                    existing[field] = value

    return unique


def discover_restaurants(
    city: str, state: str, check_menus: bool = True
) -> List[Dict]:
    """Run all scrapers for a city and return deduplicated leads."""
    all_leads = []

    # Try each source
    google = GooglePlacesScraper()
    yelp = YelpScraper()
    osm = OverpassScraper()
    menu_scraper = MenuScraper()

    logger.info(f"Searching restaurants in {city}, {state}...")

    # Google Places
    google_leads = google.search_restaurants(city, state)
    logger.info(f"  Google Places: {len(google_leads)} results")
    all_leads.extend(google_leads)

    time.sleep(1)

    # Yelp
    yelp_leads = yelp.search_restaurants(city, state)
    logger.info(f"  Yelp: {len(yelp_leads)} results")
    all_leads.extend(yelp_leads)

    time.sleep(1)

    # OpenStreetMap
    osm_leads = osm.search_restaurants(city, state)
    logger.info(f"  OSM: {len(osm_leads)} results")
    all_leads.extend(osm_leads)

    # Deduplicate
    unique_leads = deduplicate_leads(all_leads)
    logger.info(f"  Unique after dedup: {len(unique_leads)}")

    # Check menus for creme brulee
    if check_menus:
        for lead in unique_leads:
            if lead.get("website"):
                status, price = menu_scraper.scrape_menu(lead["website"])
                lead["has_creme_brulee"] = status
                lead["creme_brulee_price"] = price
                time.sleep(0.5)

    return unique_leads

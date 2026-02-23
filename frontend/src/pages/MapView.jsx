import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { fetchLeads } from '../api';
import { Star, Mail, Phone, Globe, ExternalLink, Filter } from 'lucide-react';

// Custom marker icons based on lead status
function createMarkerIcon(status) {
  const colors = {
    not_contacted: '#6d6d6d',
    contacted: '#d4882e',
    replied: '#f59e0b',
    meeting_booked: '#10b981',
    converted: '#22c55e',
  };
  const color = colors[status] || colors.not_contacted;

  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      width: 24px; height: 24px;
      background: ${color};
      border: 3px solid rgba(255,255,255,0.8);
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(0,0,0,0.4);
    "></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -16],
  });
}

// Map bounds adjuster
function FitBounds({ leads }) {
  const map = useMap();

  useEffect(() => {
    if (leads.length === 0) return;
    const coords = leads
      .filter((l) => l.latitude && l.longitude)
      .map((l) => [l.latitude, l.longitude]);
    if (coords.length > 0) {
      map.fitBounds(coords, { padding: [50, 50] });
    }
  }, [leads, map]);

  return null;
}

const CITIES = [
  'Houston', 'Dallas', 'San Antonio', 'Austin',
  'Chicago', 'Kansas City', 'Indianapolis', 'Minneapolis',
  'Miami', 'Fort Lauderdale',
];

export default function MapView() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cityFilter, setCityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    loadLeads();
  }, []);

  async function loadLeads() {
    setLoading(true);
    try {
      const data = await fetchLeads();
      setLeads(data);
    } catch (e) {
      console.error('Failed to load leads:', e);
    } finally {
      setLoading(false);
    }
  }

  const filteredLeads = leads.filter((l) => {
    if (!l.latitude || !l.longitude) return false;
    if (cityFilter && l.city !== cityFilter) return false;
    if (statusFilter && l.lead_status !== statusFilter) return false;
    return true;
  });

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-screen">
        <div className="w-12 h-12 border-2 border-velvet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 h-[calc(100vh-0px)] flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Map View</h1>
          <p className="text-dark-400 mt-1">{filteredLeads.length} locations mapped</p>
        </div>

        <div className="flex items-center gap-3">
          <select
            className="select text-sm w-40"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
          >
            <option value="">All Cities</option>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            className="select text-sm w-44"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="not_contacted">Not Contacted</option>
            <option value="contacted">Contacted</option>
            <option value="replied">Replied</option>
            <option value="meeting_booked">Meeting Booked</option>
            <option value="converted">Converted</option>
          </select>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mb-4 text-xs text-dark-400">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-dark-500 border border-white/50" /> Not Contacted
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-velvet-500 border border-white/50" /> Contacted
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-500 border border-white/50" /> Replied
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500 border border-white/50" /> Meeting Booked
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-green-500 border border-white/50" /> Converted
        </span>
      </div>

      {/* Map */}
      <div className="flex-1 rounded-xl overflow-hidden border border-dark-800">
        <MapContainer
          center={[37.0, -95.7]}
          zoom={5}
          style={{ height: '100%', width: '100%' }}
          className="z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://carto.com/">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          <FitBounds leads={filteredLeads} />

          {filteredLeads.map((lead) => (
            <Marker
              key={lead.id}
              position={[lead.latitude, lead.longitude]}
              icon={createMarkerIcon(lead.lead_status)}
            >
              <Popup>
                <div className="min-w-[220px]">
                  <h3 className="font-bold text-sm text-white mb-1">{lead.restaurant_name}</h3>
                  <p className="text-xs text-dark-400 mb-2">{lead.city}, {lead.state}</p>

                  <div className="space-y-1 text-xs">
                    {lead.google_rating && (
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 text-velvet-400 fill-current" />
                        <span className="text-dark-300">{lead.google_rating}</span>
                      </div>
                    )}
                    <div className="text-dark-300">
                      <span className="text-dark-500">Price:</span> {lead.price_range || 'N/A'}
                    </div>
                    <div className="text-dark-300">
                      <span className="text-dark-500">Creme Brulee:</span>{' '}
                      <span className={lead.has_creme_brulee === 'confirmed' ? 'text-emerald-400' : 'text-dark-400'}>
                        {lead.has_creme_brulee}
                      </span>
                    </div>
                    {lead.phone && (
                      <div className="flex items-center gap-1 text-dark-300">
                        <Phone className="w-3 h-3 text-dark-500" />
                        {lead.phone}
                      </div>
                    )}
                    {lead.email && (
                      <div className="flex items-center gap-1 text-velvet-400">
                        <Mail className="w-3 h-3" />
                        {lead.email}
                      </div>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

import { useState, useEffect, useMemo } from 'react';
import { fetchLeads, updateLead, generateEmail } from '../api';
import {
  Search, Filter, ChevronDown, ChevronUp, ExternalLink,
  Mail, Phone, Globe, MapPin, Star, X, Copy, Check,
  ChevronRight, Utensils
} from 'lucide-react';

const CITIES = [
  'Houston', 'Dallas', 'San Antonio', 'Austin',
  'Chicago', 'Kansas City', 'Indianapolis', 'Minneapolis',
  'Miami', 'Fort Lauderdale',
];

const STATUSES = [
  { value: 'not_contacted', label: 'Not Contacted', badge: 'badge-gray' },
  { value: 'contacted', label: 'Contacted', badge: 'badge-blue' },
  { value: 'replied', label: 'Replied', badge: 'badge-gold' },
  { value: 'meeting_booked', label: 'Meeting Booked', badge: 'badge-green' },
  { value: 'converted', label: 'Converted', badge: 'badge-green' },
];

const BRULEE_BADGES = {
  confirmed: 'badge-green',
  likely: 'badge-gold',
  unknown: 'badge-gray',
};

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [copied, setCopied] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [priceFilter, setPriceFilter] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [emailFilter, setEmailFilter] = useState('');
  const [bruleeFilter, setBruleeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Sorting
  const [sortBy, setSortBy] = useState('restaurant_name');
  const [sortOrder, setSortOrder] = useState('asc');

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

  const filteredLeads = useMemo(() => {
    let result = [...leads];

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (l) =>
          l.restaurant_name.toLowerCase().includes(q) ||
          l.city.toLowerCase().includes(q) ||
          (l.address && l.address.toLowerCase().includes(q))
      );
    }
    if (cityFilter) result = result.filter((l) => l.city === cityFilter);
    if (stateFilter) result = result.filter((l) => l.state === stateFilter);
    if (priceFilter) result = result.filter((l) => l.price_range === priceFilter);
    if (ratingFilter) {
      const min = parseFloat(ratingFilter);
      result = result.filter((l) => (l.google_rating || 0) >= min || (l.yelp_rating || 0) >= min);
    }
    if (emailFilter === 'yes') result = result.filter((l) => l.email);
    if (emailFilter === 'no') result = result.filter((l) => !l.email);
    if (bruleeFilter) result = result.filter((l) => l.has_creme_brulee === bruleeFilter);
    if (statusFilter) result = result.filter((l) => l.lead_status === statusFilter);

    // Sort
    result.sort((a, b) => {
      let aVal = a[sortBy] || '';
      let bVal = b[sortBy] || '';
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
      }
      aVal = String(aVal).toLowerCase();
      bVal = String(bVal).toLowerCase();
      if (sortOrder === 'asc') return aVal.localeCompare(bVal);
      return bVal.localeCompare(aVal);
    });

    return result;
  }, [leads, search, cityFilter, stateFilter, priceFilter, ratingFilter, emailFilter, bruleeFilter, statusFilter, sortBy, sortOrder]);

  function toggleSort(field) {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  }

  async function handleStatusChange(leadId, newStatus) {
    try {
      await updateLead(leadId, { lead_status: newStatus });
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, lead_status: newStatus } : l))
      );
    } catch (e) {
      console.error('Failed to update status:', e);
    }
  }

  async function handleCopyEmail(lead) {
    if (!lead.email) return;
    try {
      const email = await generateEmail(lead.id);
      await navigator.clipboard.writeText(email.body);
      setCopied(lead.id);
      setTimeout(() => setCopied(null), 2000);
    } catch (e) {
      console.error('Failed to generate/copy email:', e);
    }
  }

  function SortIcon({ field }) {
    if (sortBy !== field) return <ChevronDown className="w-3 h-3 text-dark-600" />;
    return sortOrder === 'asc'
      ? <ChevronUp className="w-3 h-3 text-velvet-400" />
      : <ChevronDown className="w-3 h-3 text-velvet-400" />;
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-screen">
        <div className="w-12 h-12 border-2 border-velvet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Leads</h1>
          <p className="text-dark-400 mt-1">{filteredLeads.length} restaurants found</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="mb-6 space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
            <input
              type="text"
              placeholder="Search restaurants, cities..."
              className="input pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary flex items-center gap-2 ${showFilters ? 'border-velvet-600 text-velvet-400' : ''}`}
          >
            <Filter className="w-4 h-4" />
            Filters
            {(cityFilter || stateFilter || priceFilter || ratingFilter || emailFilter || bruleeFilter || statusFilter) && (
              <span className="w-2 h-2 rounded-full bg-velvet-500" />
            )}
          </button>
        </div>

        {showFilters && (
          <div className="card grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            <select className="select text-sm" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
              <option value="">All Cities</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="select text-sm" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
              <option value="">All States</option>
              <option value="TX">Texas</option>
              <option value="IL">Illinois</option>
              <option value="MO">Missouri</option>
              <option value="IN">Indiana</option>
              <option value="MN">Minnesota</option>
              <option value="FL">Florida</option>
            </select>
            <select className="select text-sm" value={priceFilter} onChange={(e) => setPriceFilter(e.target.value)}>
              <option value="">All Prices</option>
              <option value="$$">$$</option>
              <option value="$$$">$$$</option>
              <option value="$$$$">$$$$</option>
            </select>
            <select className="select text-sm" value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)}>
              <option value="">Min Rating</option>
              <option value="4.5">4.5+</option>
              <option value="4.0">4.0+</option>
              <option value="3.5">3.5+</option>
            </select>
            <select className="select text-sm" value={emailFilter} onChange={(e) => setEmailFilter(e.target.value)}>
              <option value="">Email</option>
              <option value="yes">Has Email</option>
              <option value="no">No Email</option>
            </select>
            <select className="select text-sm" value={bruleeFilter} onChange={(e) => setBruleeFilter(e.target.value)}>
              <option value="">Creme Brulee</option>
              <option value="confirmed">Confirmed</option>
              <option value="likely">Likely</option>
              <option value="unknown">Unknown</option>
            </select>
            <select className="select text-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-800">
                {[
                  { field: 'restaurant_name', label: 'Restaurant' },
                  { field: 'city', label: 'City' },
                  { field: 'google_rating', label: 'Rating' },
                  { field: 'price_range', label: 'Price' },
                  { field: null, label: 'Email' },
                  { field: 'has_creme_brulee', label: 'Creme Brulee' },
                  { field: 'lead_status', label: 'Status' },
                  { field: null, label: '' },
                ].map(({ field, label }, i) => (
                  <th
                    key={i}
                    className={`text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-4 py-3 ${field ? 'cursor-pointer hover:text-dark-200' : ''}`}
                    onClick={() => field && toggleSort(field)}
                  >
                    <div className="flex items-center gap-1">
                      {label}
                      {field && <SortIcon field={field} />}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-800/50">
              {filteredLeads.map((lead) => (
                <LeadRow
                  key={lead.id}
                  lead={lead}
                  expanded={expandedId === lead.id}
                  onToggle={() => setExpandedId(expandedId === lead.id ? null : lead.id)}
                  onStatusChange={handleStatusChange}
                  onCopyEmail={handleCopyEmail}
                  copied={copied === lead.id}
                />
              ))}
            </tbody>
          </table>
        </div>
        {filteredLeads.length === 0 && (
          <div className="text-center py-12 text-dark-500">
            No leads match your filters
          </div>
        )}
      </div>
    </div>
  );
}

function LeadRow({ lead, expanded, onToggle, onStatusChange, onCopyEmail, copied }) {
  const statusObj = STATUSES.find((s) => s.value === lead.lead_status) || STATUSES[0];
  const bestRating = lead.google_rating || lead.yelp_rating;

  return (
    <>
      <tr
        className="hover:bg-dark-850/50 cursor-pointer transition-colors"
        onClick={onToggle}
      >
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <ChevronRight
              className={`w-4 h-4 text-dark-500 transition-transform ${expanded ? 'rotate-90' : ''}`}
            />
            <div>
              <div className="font-medium text-white text-sm">{lead.restaurant_name}</div>
              {lead.is_mock && (
                <span className="text-[10px] text-dark-500 uppercase">Demo data</span>
              )}
            </div>
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="text-sm text-dark-300">{lead.city}</div>
          <div className="text-xs text-dark-500">{lead.state}</div>
        </td>
        <td className="px-4 py-3">
          {bestRating ? (
            <div className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-velvet-400 fill-current" />
              <span className="text-sm text-dark-200">{bestRating}</span>
            </div>
          ) : (
            <span className="text-dark-600 text-sm">--</span>
          )}
        </td>
        <td className="px-4 py-3">
          <span className="text-sm text-velvet-300 font-medium">{lead.price_range || '--'}</span>
        </td>
        <td className="px-4 py-3">
          {lead.email ? (
            <span className="badge-green">Yes</span>
          ) : (
            <span className="badge-gray">No</span>
          )}
        </td>
        <td className="px-4 py-3">
          <span className={BRULEE_BADGES[lead.has_creme_brulee] || 'badge-gray'}>
            {lead.has_creme_brulee === 'confirmed' && '  '}
            {lead.has_creme_brulee}
            {lead.creme_brulee_price && ` (${lead.creme_brulee_price})`}
          </span>
        </td>
        <td className="px-4 py-3">
          <select
            className="text-xs bg-dark-800 border border-dark-700 rounded px-2 py-1 text-dark-300 cursor-pointer"
            value={lead.lead_status}
            onChange={(e) => {
              e.stopPropagation();
              onStatusChange(lead.id, e.target.value);
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </td>
        <td className="px-4 py-3">
          {lead.email && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onCopyEmail(lead);
              }}
              className="p-1.5 rounded hover:bg-dark-800 transition-colors"
              title="Generate & copy email"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4 text-dark-400" />
              )}
            </button>
          )}
        </td>
      </tr>

      {/* Expanded Detail */}
      {expanded && (
        <tr>
          <td colSpan={8} className="bg-dark-850/30 px-8 py-5 border-b border-dark-800">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-dark-300 uppercase tracking-wide mb-3">Contact</h4>
                {lead.address && (
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-dark-500 mt-0.5 shrink-0" />
                    <span className="text-dark-300">{lead.address}</span>
                  </div>
                )}
                {lead.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-dark-500 shrink-0" />
                    <a href={`tel:${lead.phone}`} className="text-velvet-400 hover:underline">{lead.phone}</a>
                  </div>
                )}
                {lead.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="w-4 h-4 text-dark-500 shrink-0" />
                    <a href={`mailto:${lead.email}`} className="text-velvet-400 hover:underline">{lead.email}</a>
                  </div>
                )}
                {lead.website && (
                  <div className="flex items-center gap-2 text-sm">
                    <Globe className="w-4 h-4 text-dark-500 shrink-0" />
                    <a href={lead.website} target="_blank" rel="noreferrer" className="text-velvet-400 hover:underline truncate max-w-[200px]">
                      {lead.website.replace(/^https?:\/\//, '')}
                    </a>
                    <ExternalLink className="w-3 h-3 text-dark-500" />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-dark-300 uppercase tracking-wide mb-3">Details</h4>
                <div className="text-sm text-dark-400">
                  <span className="text-dark-500">Source:</span>{' '}
                  <span className="text-dark-300">{lead.source || 'N/A'}</span>
                </div>
                <div className="text-sm text-dark-400">
                  <span className="text-dark-500">Google Rating:</span>{' '}
                  <span className="text-dark-300">{lead.google_rating || 'N/A'}</span>
                </div>
                <div className="text-sm text-dark-400">
                  <span className="text-dark-500">Yelp Rating:</span>{' '}
                  <span className="text-dark-300">{lead.yelp_rating || 'N/A'}</span>
                </div>
                <div className="text-sm text-dark-400">
                  <span className="text-dark-500">Price Range:</span>{' '}
                  <span className="text-velvet-300 font-medium">{lead.price_range || 'N/A'}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-dark-300 uppercase tracking-wide mb-3">Menu</h4>
                <div className="text-sm text-dark-400">
                  <span className="text-dark-500">Creme Brulee:</span>{' '}
                  <span className={`font-medium ${lead.has_creme_brulee === 'confirmed' ? 'text-emerald-400' : lead.has_creme_brulee === 'likely' ? 'text-amber-400' : 'text-dark-400'}`}>
                    {lead.has_creme_brulee}
                  </span>
                </div>
                {lead.creme_brulee_price && (
                  <div className="text-sm text-dark-400">
                    <span className="text-dark-500">Price:</span>{' '}
                    <span className="text-dark-300">{lead.creme_brulee_price}</span>
                  </div>
                )}
                {lead.menu_url && (
                  <a
                    href={lead.menu_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-velvet-400 hover:underline mt-1"
                  >
                    View Menu <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

import { useState } from 'react';
import { exportLeadsCSV, exportEmailsCSV } from '../api';
import { Download, FileSpreadsheet, Mail, Filter } from 'lucide-react';

const CITIES = [
  'Houston', 'Dallas', 'San Antonio', 'Austin',
  'Chicago', 'Kansas City', 'Indianapolis', 'Minneapolis',
  'Miami', 'Fort Lauderdale',
];

export default function Export() {
  const [cityFilter, setCityFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [bruleeFilter, setBruleeFilter] = useState('');
  const [emailOnly, setEmailOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  function getParams() {
    const params = {};
    if (cityFilter) params.city = cityFilter;
    if (stateFilter) params.state = stateFilter;
    if (bruleeFilter) params.has_creme_brulee = bruleeFilter;
    if (emailOnly) params.has_email = true;
    if (statusFilter) params.lead_status = statusFilter;
    return params;
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white">Data Export</h1>
        <p className="text-dark-400 mt-1">Download leads and email lists as CSV files</p>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-dark-400" />
          <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wide">Export Filters</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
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
          <select className="select text-sm" value={bruleeFilter} onChange={(e) => setBruleeFilter(e.target.value)}>
            <option value="">All (Creme Brulee)</option>
            <option value="confirmed">Confirmed</option>
            <option value="likely">Likely</option>
            <option value="unknown">Unknown</option>
          </select>
          <select className="select text-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="not_contacted">Not Contacted</option>
            <option value="contacted">Contacted</option>
            <option value="replied">Replied</option>
            <option value="meeting_booked">Meeting Booked</option>
            <option value="converted">Converted</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-dark-300 cursor-pointer">
            <input
              type="checkbox"
              checked={emailOnly}
              onChange={(e) => setEmailOnly(e.target.checked)}
              className="w-4 h-4 rounded border-dark-600 bg-dark-800 text-velvet-500 focus:ring-velvet-600"
            />
            With email only
          </label>
        </div>
      </div>

      {/* Export Options */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Full Export */}
        <div className="card-hover">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-velvet-900/40 border border-velvet-700/30 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-6 h-6 text-velvet-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-white mb-1">Full Leads Export</h3>
              <p className="text-sm text-dark-400 mb-4">
                Export all lead data including restaurant name, address, city, state,
                phone, email, website, ratings, creme brulee status, and outreach status.
              </p>
              <button
                onClick={() => exportLeadsCSV(getParams())}
                className="btn-primary flex items-center gap-2 text-sm"
              >
                <Download className="w-4 h-4" />
                Download Leads CSV
              </button>
            </div>
          </div>
        </div>

        {/* Email List Export */}
        <div className="card-hover">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-emerald-900/40 border border-emerald-700/30 flex items-center justify-center shrink-0">
              <Mail className="w-6 h-6 text-emerald-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-white mb-1">Email List Export</h3>
              <p className="text-sm text-dark-400 mb-4">
                Export restaurant names and email addresses only — optimized for
                bulk outreach tools like Mailchimp, SendGrid, or Lemlist.
              </p>
              <button
                onClick={() => exportEmailsCSV(getParams())}
                className="btn-primary flex items-center gap-2 text-sm bg-emerald-700 hover:bg-emerald-600"
              >
                <Download className="w-4 h-4" />
                Download Email CSV
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="mt-8 text-sm text-dark-500 bg-dark-900 border border-dark-800 rounded-lg p-4">
        <p>
          <strong className="text-dark-400">Note:</strong> All exported data is based on your current filters above.
          CSV files can be opened in Excel, Google Sheets, or imported into CRM and email marketing tools.
        </p>
      </div>
    </div>
  );
}

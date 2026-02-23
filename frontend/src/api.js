const API_BASE = '/api';

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const error = await res.text();
    throw new Error(`API Error ${res.status}: ${error}`);
  }
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return res.json();
  }
  return res;
}

// Dashboard
export const fetchStats = () => request('/dashboard/stats');
export const fetchCities = () => request('/dashboard/cities');

// Leads
export const fetchLeads = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, value);
    }
  });
  const qs = query.toString();
  return request(`/leads${qs ? '?' + qs : ''}`);
};

export const fetchLead = (id) => request(`/leads/${id}`);

export const updateLead = (id, data) =>
  request(`/leads/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

export const deleteLead = (id) =>
  request(`/leads/${id}`, { method: 'DELETE' });

// Email Templates
export const fetchTemplates = () => request('/templates');
export const fetchTemplate = (id) => request(`/templates/${id}`);
export const createTemplate = (data) =>
  request('/templates', { method: 'POST', body: JSON.stringify(data) });
export const updateTemplate = (id, data) =>
  request(`/templates/${id}`, { method: 'PATCH', body: JSON.stringify(data) });

// Email Generation
export const generateEmail = (leadId, templateId = null) => {
  const qs = templateId ? `?template_id=${templateId}` : '';
  return request(`/leads/${leadId}/generate-email${qs}`, { method: 'POST' });
};
export const generateEmailsBulk = (leadIds = null, templateId = null) =>
  request('/leads/generate-emails-bulk', {
    method: 'POST',
    body: JSON.stringify({ lead_ids: leadIds, template_id: templateId }),
  });

// Export
export const exportLeadsCSV = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, value);
    }
  });
  const qs = query.toString();
  window.open(`${API_BASE}/export/leads${qs ? '?' + qs : ''}`, '_blank');
};

export const exportEmailsCSV = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, value);
    }
  });
  const qs = query.toString();
  window.open(`${API_BASE}/export/emails${qs ? '?' + qs : ''}`, '_blank');
};

// Scraping
export const startScrape = (cities = null) =>
  request('/scrape', { method: 'POST', body: JSON.stringify({ cities }) });
export const fetchScrapeJobs = () => request('/scrape/jobs');
export const fetchTargetCities = () => request('/scrape/cities');

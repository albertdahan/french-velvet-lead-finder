import { useState, useEffect } from 'react';
import {
  fetchLeads, fetchTemplates, updateTemplate, createTemplate,
  generateEmail, generateEmailsBulk, updateLead
} from '../api';
import {
  Mail, Copy, Check, Send, Edit3, Save, Plus, Users,
  ChevronDown, Eye, Sparkles, X
} from 'lucide-react';

const OUTREACH_STATUSES = [
  { value: 'not_sent', label: 'Not Sent', badge: 'badge-gray' },
  { value: 'sent', label: 'Sent', badge: 'badge-blue' },
  { value: 'replied', label: 'Replied', badge: 'badge-gold' },
  { value: 'meeting_booked', label: 'Meeting Booked', badge: 'badge-green' },
  { value: 'converted', label: 'Converted', badge: 'badge-green' },
];

export default function Outreach() {
  const [leads, setLeads] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [activeTemplate, setActiveTemplate] = useState(null);
  const [editingTemplate, setEditingTemplate] = useState(false);
  const [tempTemplate, setTempTemplate] = useState({ name: '', subject: '', body: '' });
  const [loading, setLoading] = useState(true);
  const [previewLead, setPreviewLead] = useState(null);
  const [previewEmail, setPreviewEmail] = useState(null);
  const [copied, setCopied] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [tab, setTab] = useState('queue'); // queue | template

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [leadsData, templatesData] = await Promise.all([
        fetchLeads({ has_email: true }),
        fetchTemplates(),
      ]);
      setLeads(leadsData);
      setTemplates(templatesData);
      if (templatesData.length > 0) {
        setActiveTemplate(templatesData[0]);
        setTempTemplate({
          name: templatesData[0].name,
          subject: templatesData[0].subject,
          body: templatesData[0].body,
        });
      }
    } catch (e) {
      console.error('Failed to load outreach data:', e);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveTemplate() {
    try {
      if (activeTemplate) {
        const updated = await updateTemplate(activeTemplate.id, tempTemplate);
        setTemplates((prev) =>
          prev.map((t) => (t.id === updated.id ? updated : t))
        );
        setActiveTemplate(updated);
      }
      setEditingTemplate(false);
    } catch (e) {
      console.error('Failed to save template:', e);
    }
  }

  async function handlePreview(lead) {
    try {
      const email = await generateEmail(lead.id);
      setPreviewLead(lead);
      setPreviewEmail(email);
    } catch (e) {
      console.error('Failed to generate preview:', e);
    }
  }

  async function handleCopy(lead) {
    try {
      const email = await generateEmail(lead.id);
      await navigator.clipboard.writeText(
        `Subject: ${email.subject}\n\n${email.body}`
      );
      setCopied(lead.id);
      setTimeout(() => setCopied(null), 2000);
    } catch (e) {
      console.error('Failed to copy:', e);
    }
  }

  async function handleGenerateAll() {
    setGenerating(true);
    try {
      const emailLeadIds = leads.filter((l) => l.email).map((l) => l.id);
      await generateEmailsBulk(emailLeadIds);
      await loadData();
    } catch (e) {
      console.error('Failed to generate all:', e);
    } finally {
      setGenerating(false);
    }
  }

  async function handleOutreachStatus(leadId, status) {
    try {
      await updateLead(leadId, { outreach_status: status });
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, outreach_status: status } : l))
      );
    } catch (e) {
      console.error('Failed to update outreach status:', e);
    }
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-screen">
        <div className="w-12 h-12 border-2 border-velvet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const leadsWithEmail = leads.filter((l) => l.email);
  const byStatus = {};
  OUTREACH_STATUSES.forEach((s) => {
    byStatus[s.value] = leadsWithEmail.filter((l) => l.outreach_status === s.value).length;
  });

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Email Outreach</h1>
          <p className="text-dark-400 mt-1">{leadsWithEmail.length} leads with email addresses</p>
        </div>
        <button
          onClick={handleGenerateAll}
          disabled={generating}
          className="btn-primary flex items-center gap-2"
        >
          <Sparkles className={`w-4 h-4 ${generating ? 'animate-pulse' : ''}`} />
          {generating ? 'Generating...' : 'Generate All Emails'}
        </button>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-5 gap-3 mb-6">
        {OUTREACH_STATUSES.map((s) => (
          <div key={s.value} className="card text-center">
            <div className="text-2xl font-bold text-white">{byStatus[s.value] || 0}</div>
            <div className="text-xs text-dark-400 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-dark-800">
        <button
          onClick={() => setTab('queue')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === 'queue'
              ? 'border-velvet-500 text-velvet-300'
              : 'border-transparent text-dark-400 hover:text-dark-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Outreach Queue
          </div>
        </button>
        <button
          onClick={() => setTab('template')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === 'template'
              ? 'border-velvet-500 text-velvet-300'
              : 'border-transparent text-dark-400 hover:text-dark-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4" />
            Email Template
          </div>
        </button>
      </div>

      {tab === 'queue' && (
        <div className="card overflow-hidden p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-800">
                <th className="text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-4 py-3">Restaurant</th>
                <th className="text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-4 py-3">City</th>
                <th className="text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-4 py-3">Email</th>
                <th className="text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-4 py-3">Creme Brulee</th>
                <th className="text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-4 py-3">Status</th>
                <th className="text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-800/50">
              {leadsWithEmail.map((lead) => (
                <tr key={lead.id} className="hover:bg-dark-850/50 transition-colors">
                  <td className="px-4 py-3">
                    <span className="text-sm font-medium text-white">{lead.restaurant_name}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-dark-300">{lead.city}, {lead.state}</td>
                  <td className="px-4 py-3 text-sm text-velvet-400">{lead.email}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs ${
                      lead.has_creme_brulee === 'confirmed' ? 'text-emerald-400' :
                      lead.has_creme_brulee === 'likely' ? 'text-amber-400' : 'text-dark-500'
                    }`}>
                      {lead.has_creme_brulee}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      className="text-xs bg-dark-800 border border-dark-700 rounded px-2 py-1 text-dark-300 cursor-pointer"
                      value={lead.outreach_status}
                      onChange={(e) => handleOutreachStatus(lead.id, e.target.value)}
                    >
                      {OUTREACH_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handlePreview(lead)}
                        className="p-1.5 rounded hover:bg-dark-800 transition-colors"
                        title="Preview email"
                      >
                        <Eye className="w-4 h-4 text-dark-400" />
                      </button>
                      <button
                        onClick={() => handleCopy(lead)}
                        className="p-1.5 rounded hover:bg-dark-800 transition-colors"
                        title="Copy email"
                      >
                        {copied === lead.id ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Copy className="w-4 h-4 text-dark-400" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {leadsWithEmail.length === 0 && (
            <div className="text-center py-12 text-dark-500">
              No leads with email addresses found
            </div>
          )}
        </div>
      )}

      {tab === 'template' && activeTemplate && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Email Template</h3>
            {editingTemplate ? (
              <div className="flex gap-2">
                <button onClick={() => setEditingTemplate(false)} className="btn-secondary text-sm">
                  Cancel
                </button>
                <button onClick={handleSaveTemplate} className="btn-primary text-sm flex items-center gap-1">
                  <Save className="w-4 h-4" /> Save
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setTempTemplate({
                    name: activeTemplate.name,
                    subject: activeTemplate.subject,
                    body: activeTemplate.body,
                  });
                  setEditingTemplate(true);
                }}
                className="btn-secondary text-sm flex items-center gap-1"
              >
                <Edit3 className="w-4 h-4" /> Edit Template
              </button>
            )}
          </div>

          {editingTemplate ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-dark-400 mb-1">Template Name</label>
                <input
                  className="input"
                  value={tempTemplate.name}
                  onChange={(e) => setTempTemplate({ ...tempTemplate, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm text-dark-400 mb-1">
                  Subject Line
                  <span className="text-dark-600 ml-2">Use {'{restaurant_name}'} and {'{city}'} as placeholders</span>
                </label>
                <input
                  className="input"
                  value={tempTemplate.subject}
                  onChange={(e) => setTempTemplate({ ...tempTemplate, subject: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm text-dark-400 mb-1">Email Body</label>
                <textarea
                  className="input min-h-[300px] font-mono text-sm"
                  value={tempTemplate.body}
                  onChange={(e) => setTempTemplate({ ...tempTemplate, body: e.target.value })}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-dark-500 mb-1">Subject</label>
                <div className="text-dark-200 bg-dark-850 rounded-lg px-4 py-2 text-sm border border-dark-800">
                  {activeTemplate.subject}
                </div>
              </div>
              <div>
                <label className="block text-sm text-dark-500 mb-1">Body</label>
                <pre className="text-dark-200 bg-dark-850 rounded-lg px-4 py-3 text-sm whitespace-pre-wrap font-sans border border-dark-800 max-h-[400px] overflow-y-auto">
                  {activeTemplate.body}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Email Preview Modal */}
      {previewEmail && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-8" onClick={() => setPreviewEmail(null)}>
          <div className="bg-dark-900 border border-dark-800 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-dark-800">
              <h3 className="font-semibold text-white">Email Preview — {previewLead?.restaurant_name}</h3>
              <button onClick={() => setPreviewEmail(null)} className="p-1 hover:bg-dark-800 rounded">
                <X className="w-5 h-5 text-dark-400" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs text-dark-500 uppercase tracking-wide">To</label>
                <p className="text-dark-200 text-sm">{previewLead?.email}</p>
              </div>
              <div>
                <label className="text-xs text-dark-500 uppercase tracking-wide">Subject</label>
                <p className="text-dark-200 text-sm">{previewEmail.subject}</p>
              </div>
              <div>
                <label className="text-xs text-dark-500 uppercase tracking-wide">Body</label>
                <pre className="text-dark-200 text-sm whitespace-pre-wrap font-sans mt-1 bg-dark-850 rounded-lg p-4 border border-dark-800">
                  {previewEmail.body}
                </pre>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(
                      `Subject: ${previewEmail.subject}\n\n${previewEmail.body}`
                    );
                    setCopied('preview');
                    setTimeout(() => setCopied(null), 2000);
                  }}
                  className="btn-primary flex items-center gap-2 text-sm"
                >
                  {copied === 'preview' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied === 'preview' ? 'Copied!' : 'Copy to Clipboard'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

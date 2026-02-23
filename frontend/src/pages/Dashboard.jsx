import { useState, useEffect } from 'react';
import { fetchStats, fetchCities, startScrape } from '../api';
import {
  Users, Mail, ChefHat, TrendingUp, MapPin, Star,
  RefreshCw, ArrowRight, Building2, Utensils
} from 'lucide-react';

const STATE_LABELS = {
  TX: 'Texas', IL: 'Illinois', MO: 'Missouri',
  IN: 'Indiana', MN: 'Minnesota', FL: 'Florida',
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scraping, setScraping] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [s, c] = await Promise.all([fetchStats(), fetchCities()]);
      setStats(s);
      setCities(c);
    } catch (e) {
      console.error('Failed to load dashboard data:', e);
    } finally {
      setLoading(false);
    }
  }

  async function handleRefresh() {
    setScraping(true);
    try {
      await startScrape();
      setTimeout(loadData, 3000);
    } catch (e) {
      console.error('Scrape failed:', e);
    } finally {
      setScraping(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-velvet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-dark-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const conversionRate = stats.total_leads > 0
    ? ((stats.leads_with_creme_brulee / stats.total_leads) * 100).toFixed(1)
    : 0;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Dashboard</h1>
          <p className="text-dark-400 mt-1">French Velvet sales prospecting overview</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={scraping}
          className="btn-primary flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${scraping ? 'animate-spin' : ''}`} />
          {scraping ? 'Scraping...' : 'Refresh Data'}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KPICard
          title="Total Leads"
          value={stats.total_leads}
          icon={Building2}
          color="velvet"
          subtitle="Restaurants found"
        />
        <KPICard
          title="With Creme Brulee"
          value={stats.leads_with_creme_brulee}
          icon={Utensils}
          color="amber"
          subtitle={`${conversionRate}% of all leads`}
        />
        <KPICard
          title="With Email"
          value={stats.leads_with_email}
          icon={Mail}
          color="emerald"
          subtitle="Ready for outreach"
        />
        <KPICard
          title="Cities Covered"
          value={Object.keys(stats.leads_by_city).length}
          icon={MapPin}
          color="blue"
          subtitle="Across target markets"
        />
      </div>

      {/* Funnel & Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Lead Status Funnel */}
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-4">Lead Funnel</h3>
          <div className="space-y-3">
            {[
              { label: 'Not Contacted', key: 'not_contacted', color: 'bg-dark-600' },
              { label: 'Contacted', key: 'contacted', color: 'bg-velvet-600' },
              { label: 'Replied', key: 'replied', color: 'bg-amber-500' },
              { label: 'Meeting Booked', key: 'meeting_booked', color: 'bg-emerald-500' },
              { label: 'Converted', key: 'converted', color: 'bg-green-400' },
            ].map(({ label, key, color }) => {
              const count = stats.leads_by_status[key] || 0;
              const pct = stats.total_leads > 0 ? (count / stats.total_leads) * 100 : 0;
              return (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-dark-300">{label}</span>
                    <span className="text-dark-400">{count}</span>
                  </div>
                  <div className="w-full bg-dark-800 rounded-full h-2">
                    <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* State Breakdown */}
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-4">By State</h3>
          <div className="space-y-3">
            {Object.entries(stats.leads_by_state)
              .sort((a, b) => b[1] - a[1])
              .map(([state, count]) => {
                const pct = stats.total_leads > 0 ? (count / stats.total_leads) * 100 : 0;
                return (
                  <div key={state}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-dark-300">{STATE_LABELS[state] || state}</span>
                      <span className="text-dark-400">{count} leads</span>
                    </div>
                    <div className="w-full bg-dark-800 rounded-full h-2">
                      <div className="bg-velvet-500 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* City Breakdown Cards */}
      <h3 className="text-lg font-semibold text-white mb-4">City Breakdown</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {cities.map((city) => (
          <div key={`${city.city}-${city.state}`} className="card-hover">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="font-semibold text-white">{city.city}</h4>
                <p className="text-xs text-dark-400">{city.state}</p>
              </div>
              {city.avg_rating && (
                <div className="flex items-center gap-1 text-velvet-400">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span className="text-sm">{city.avg_rating}</span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-lg font-bold text-white">{city.total_leads}</div>
                <div className="text-[10px] text-dark-500 uppercase tracking-wide">Total</div>
              </div>
              <div>
                <div className="text-lg font-bold text-velvet-400">{city.with_creme_brulee}</div>
                <div className="text-[10px] text-dark-500 uppercase tracking-wide">Brulee</div>
              </div>
              <div>
                <div className="text-lg font-bold text-emerald-400">{city.with_email}</div>
                <div className="text-[10px] text-dark-500 uppercase tracking-wide">Email</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function KPICard({ title, value, icon: Icon, color, subtitle }) {
  const colorMap = {
    velvet: 'from-velvet-600/20 to-velvet-800/10 border-velvet-700/30 text-velvet-400',
    amber: 'from-amber-600/20 to-amber-800/10 border-amber-700/30 text-amber-400',
    emerald: 'from-emerald-600/20 to-emerald-800/10 border-emerald-700/30 text-emerald-400',
    blue: 'from-blue-600/20 to-blue-800/10 border-blue-700/30 text-blue-400',
  };
  const styles = colorMap[color] || colorMap.velvet;

  return (
    <div className={`bg-gradient-to-br ${styles} border rounded-xl p-6`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-dark-400">{title}</span>
        <Icon className={`w-5 h-5 ${styles.split(' ').pop()}`} />
      </div>
      <div className="text-3xl font-bold text-white">{value}</div>
      <div className="text-xs text-dark-500 mt-1">{subtitle}</div>
    </div>
  );
}

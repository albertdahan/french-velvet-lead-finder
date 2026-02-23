import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Wine, LayoutDashboard, Users, Map, Mail, Download, RefreshCw } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import MapView from './pages/MapView';
import Outreach from './pages/Outreach';
import Export from './pages/Export';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/leads', icon: Users, label: 'Leads' },
  { path: '/map', icon: Map, label: 'Map' },
  { path: '/outreach', icon: Mail, label: 'Outreach' },
  { path: '/export', icon: Download, label: 'Export' },
];

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex">
        {/* Sidebar */}
        <aside className="w-64 bg-dark-900 border-r border-dark-800 flex flex-col fixed h-full z-20">
          <div className="p-6 border-b border-dark-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-velvet-500 to-velvet-700 flex items-center justify-center">
                <Wine className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-velvet-300">French Velvet</h1>
                <p className="text-xs text-dark-400">Lead Finder</p>
              </div>
            </div>
          </div>
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map(({ path, icon: Icon, label }) => (
              <NavLink
                key={path}
                to={path}
                end={path === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-velvet-900/40 text-velvet-300 border border-velvet-700/30'
                      : 'text-dark-400 hover:text-dark-200 hover:bg-dark-850'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="p-4 border-t border-dark-800">
            <div className="text-xs text-dark-500 text-center">
              <p>Mock data for demo</p>
              <p className="text-dark-600 mt-1">v1.0.0</p>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 ml-64">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/leads" element={<Leads />} />
            <Route path="/map" element={<MapView />} />
            <Route path="/outreach" element={<Outreach />} />
            <Route path="/export" element={<Export />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

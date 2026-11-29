import React from 'react';
import {
  LayoutDashboard,
  Receipt,
  PieChart,
  Bot,
  Target,
  FileText,
  User,
  ChevronDown,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { ProfileSummary } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedProfileId: string;
  setSelectedProfileId: (id: string) => void;
  profiles: ProfileSummary[];
  systemHealth: string;
  llmProvider: string;
  onRetryConnection?: () => void;
}

const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Home',
    icon: LayoutDashboard,
    activeClass: 'bg-gradient-to-r from-sky-500/25 to-cyan-500/25 text-sky-200 border-sky-400/50 shadow-sky-500/15',
    iconActive: 'text-sky-300',
  },
  {
    id: 'tax',
    label: 'Tax Planner',
    shortLabel: 'Tax',
    icon: Receipt,
    activeClass: 'bg-gradient-to-r from-emerald-500/25 to-teal-500/25 text-emerald-200 border-emerald-400/50 shadow-emerald-500/15',
    iconActive: 'text-emerald-300',
  },
  {
    id: 'portfolio',
    label: 'Portfolio',
    shortLabel: 'Portfolio',
    icon: PieChart,
    activeClass: 'bg-gradient-to-r from-violet-500/25 to-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/50 shadow-fuchsia-500/15',
    iconActive: 'text-fuchsia-300',
  },
  {
    id: 'advisory',
    label: 'AI Advisory',
    shortLabel: 'AI Chat',
    icon: Bot,
    activeClass: 'bg-gradient-to-r from-indigo-500/25 to-purple-500/25 text-indigo-200 border-indigo-400/50 shadow-indigo-500/15',
    iconActive: 'text-indigo-300',
  },
  {
    id: 'goals',
    label: 'Goals',
    shortLabel: 'Goals',
    icon: Target,
    activeClass: 'bg-gradient-to-r from-amber-500/25 to-orange-500/25 text-amber-200 border-amber-400/50 shadow-amber-500/15',
    iconActive: 'text-amber-300',
  },
  {
    id: 'reports',
    label: 'Reports',
    shortLabel: 'Reports',
    icon: FileText,
    activeClass: 'bg-gradient-to-r from-rose-500/25 to-pink-500/25 text-rose-200 border-rose-400/50 shadow-rose-500/15',
    iconActive: 'text-rose-300',
  },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  selectedProfileId,
  setSelectedProfileId,
  profiles,
  systemHealth,
  llmProvider,
  onRetryConnection
}) => {
  const currentIdx = profiles.findIndex((p) => p.profile_id === selectedProfileId);

  const cycleProfile = (delta: number) => {
    if (profiles.length === 0) return;
    const nextIdx = (currentIdx + delta + profiles.length) % profiles.length;
    setSelectedProfileId(profiles[nextIdx].profile_id);
  };

  const healthConfig =
    systemHealth === 'healthy'
      ? { dot: 'bg-emerald-400 animate-pulse', text: 'Online', pill: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' }
      : systemHealth === 'connecting'
      ? { dot: 'bg-sky-400 animate-ping', text: 'Waking up...', pill: 'border-sky-500/40 bg-sky-500/10 text-sky-300' }
      : { dot: 'bg-amber-400', text: systemHealth, pill: 'border-amber-500/40 bg-amber-500/10 text-amber-300' };

  return (
    <header className="border-b border-slate-700/60 bg-slate-900/85 backdrop-blur-xl sticky top-0 z-40 shadow-lg shadow-black/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          onClick={() => setActiveTab('dashboard')}
          className="flex items-center gap-3 text-left group shrink-0"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-indigo-500/30 transition-transform duration-200 group-hover:scale-105">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-display font-extrabold text-xl bg-gradient-to-r from-white via-sky-200 to-fuchsia-200 bg-clip-text text-transparent tracking-tight leading-none">
              AegisFinance
            </div>
            <span className="hidden sm:inline-block mt-1 text-xs font-semibold text-sky-300/90">
              3-Agent AI Planner
            </span>
          </div>
        </button>

        {/* Navigation Tabs (Desktop) */}
        <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-1.5 bg-slate-950/60 p-1.5 rounded-2xl border border-slate-800/80">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-btn-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 border ${
                  isActive
                    ? `${item.activeClass} shadow-md`
                    : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? item.iconActive : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Profile Selector & System Health */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-slate-800/90 border border-slate-600/70 rounded-xl p-1">
            <button
              type="button"
              onClick={() => cycleProfile(-1)}
              title="Previous Profile"
              aria-label="Previous Profile"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="relative flex items-center">
              <User className="w-4 h-4 text-sky-400 absolute left-2.5 pointer-events-none" />
              <select
                id="profile-selector"
                aria-label="Active Financial Profile"
                value={selectedProfileId}
                onChange={(e) => setSelectedProfileId(e.target.value)}
                className="bg-transparent text-slate-100 text-sm font-medium rounded-lg pl-8 pr-7 py-1.5 focus:outline-none cursor-pointer appearance-none max-w-[190px] sm:max-w-[230px] truncate"
              >
                {profiles.length === 0 ? (
                  <option value={selectedProfileId} className="bg-slate-900">
                    Loading profiles...
                  </option>
                ) : (
                  profiles.map((p) => (
                    <option key={p.profile_id} value={p.profile_id} className="bg-slate-900 text-slate-100">
                      {p.profile_id} • {p.age}y • ₹{(p.annual_income / 100000).toFixed(1)}L
                    </option>
                  ))
                )}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 pointer-events-none" />
            </div>

            <button
              type="button"
              onClick={() => cycleProfile(1)}
              title="Next Profile"
              aria-label="Next Profile"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (systemHealth !== 'healthy' && onRetryConnection) {
                onRetryConnection();
              }
            }}
            className={`hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${healthConfig.pill} ${
              systemHealth !== 'healthy' ? 'cursor-pointer hover:opacity-90' : 'cursor-default'
            }`}
            title={
              systemHealth !== 'healthy'
                ? `Backend: ${systemHealth} — click to reconnect`
                : `Backend: ${systemHealth} • AI Mode: ${llmProvider}`
            }
          >
            <span className={`w-2.5 h-2.5 rounded-full ${healthConfig.dot}`} />
            <span>{healthConfig.text}</span>
          </button>
        </div>
      </div>

      {/* Tablet / Mobile Nav Bar */}
      <nav aria-label="Mobile Navigation" className="lg:hidden flex overflow-x-auto border-t border-slate-800/80 px-3 py-2 gap-2 bg-slate-950/60">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all border ${
                isActive
                  ? `${item.activeClass} shadow-sm`
                  : 'border-transparent text-slate-300 hover:bg-slate-800/70'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? item.iconActive : 'text-slate-400'}`} />
              {item.shortLabel}
            </button>
          );
        })}
      </nav>
    </header>
  );
};

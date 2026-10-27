import React from 'react';
import {
  LayoutDashboard,
  Receipt,
  PieChart,
  Bot,
  Target,
  FileText,
  User,
  Activity,
  ChevronDown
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
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  selectedProfileId,
  setSelectedProfileId,
  profiles,
  systemHealth,
  llmProvider
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tax', label: 'Tax Planner (Agent 1)', icon: Receipt },
    { id: 'portfolio', label: 'Portfolio (Agent 2)', icon: PieChart },
    { id: 'advisory', label: 'AI Advisory (Agent 3)', icon: Bot },
    { id: 'goals', label: 'Financial Goals', icon: Target },
    { id: 'reports', label: 'Reports', icon: FileText },
  ];

  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 via-indigo-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-sky-500/20">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="font-bold text-lg bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent tracking-tight">
              AegisFinance AI
            </span>
            <span className="hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20">
              3-Agent Engine
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav aria-label="Main Navigation" className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-btn-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30 shadow-sm shadow-sky-500/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Profile Selector & System Health */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center">
            <User className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <select
              id="profile-selector"
              aria-label="Active Financial Profile"
              value={selectedProfileId}
              onChange={(e) => setSelectedProfileId(e.target.value)}
              className="bg-slate-800 text-slate-200 text-xs rounded-lg pl-8 pr-7 py-2 border border-slate-700 focus:outline-none focus:border-sky-500 cursor-pointer appearance-none"
            >
              {profiles.map((p) => (
                <option key={p.profile_id} value={p.profile_id}>
                  {p.profile_id} - Age {p.age} ({p.employment_type})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
          </div>

          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/80 text-[11px]"
            title={`LLM Provider: ${llmProvider}`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                systemHealth === 'healthy' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span className="text-slate-300 font-medium capitalize hidden lg:inline">
              {systemHealth}
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      <nav aria-label="Mobile Navigation" className="md:hidden flex overflow-x-auto border-t border-slate-800 px-2 py-1 gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs whitespace-nowrap ${
                isActive ? 'bg-sky-500/20 text-sky-300 font-semibold' : 'text-slate-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label.split(' ')[0]}
            </button>
          );
        })}
      </nav>
    </header>
  );
};

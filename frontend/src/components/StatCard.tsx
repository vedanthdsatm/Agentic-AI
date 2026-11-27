import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  badge?: string;
  badgeColor?: 'emerald' | 'sky' | 'amber' | 'indigo' | 'rose';
  trend?: string;
}

const COLOR_THEMES = {
  emerald: {
    topBar: 'from-emerald-400 to-teal-500',
    iconBg: 'bg-gradient-to-br from-emerald-500/25 to-teal-500/20 text-emerald-300 border-emerald-400/30',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    glow: 'hover:border-emerald-400/50 hover:shadow-emerald-500/15',
  },
  sky: {
    topBar: 'from-sky-400 to-cyan-500',
    iconBg: 'bg-gradient-to-br from-sky-500/25 to-cyan-500/20 text-sky-300 border-sky-400/30',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    glow: 'hover:border-sky-400/50 hover:shadow-sky-500/15',
  },
  amber: {
    topBar: 'from-amber-400 to-orange-500',
    iconBg: 'bg-gradient-to-br from-amber-500/25 to-orange-500/20 text-amber-300 border-amber-400/30',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    glow: 'hover:border-amber-400/50 hover:shadow-amber-500/15',
  },
  indigo: {
    topBar: 'from-indigo-400 to-fuchsia-500',
    iconBg: 'bg-gradient-to-br from-indigo-500/25 to-fuchsia-500/20 text-indigo-300 border-indigo-400/30',
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
    glow: 'hover:border-indigo-400/50 hover:shadow-indigo-500/15',
  },
  rose: {
    topBar: 'from-rose-400 to-pink-500',
    iconBg: 'bg-gradient-to-br from-rose-500/25 to-pink-500/20 text-rose-300 border-rose-400/30',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
    glow: 'hover:border-rose-400/50 hover:shadow-rose-500/15',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  badgeColor = 'sky',
  trend
}) => {
  const theme = COLOR_THEMES[badgeColor];

  return (
    <div className={`glass-card-hover relative overflow-hidden p-5 sm:p-6 ${theme.glow}`}>
      <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${theme.topBar}`} />

      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-sm font-semibold text-slate-300 tracking-wide">{title}</span>
        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${theme.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="text-2xl sm:text-3xl font-bold font-display text-white tracking-tight">
          {value}
        </div>
        {badge && (
          <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${theme.badge}`}>
            {badge}
          </span>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-sm text-slate-300/90">
          {subtitle && <span className="leading-snug">{subtitle}</span>}
          {trend && <span className="text-emerald-400 font-semibold shrink-0">{trend}</span>}
        </div>
      )}
    </div>
  );
};

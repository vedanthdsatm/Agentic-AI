import React, { useState, useEffect } from 'react';
import {
  Target,
  Calendar,
  Clock,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  Wallet
} from 'lucide-react';
import { FinancialProfile, GoalSchema, GoalFeasibilityResult } from '../types';
import { fetchGoals } from '../api';

interface GoalsPageProps {
  profile: FinancialProfile | null;
}

const GOAL_ACCENTS = [
  'from-sky-400 to-cyan-500',
  'from-emerald-400 to-teal-500',
  'from-violet-400 to-fuchsia-500',
  'from-amber-400 to-orange-500',
  'from-rose-400 to-pink-500',
];

export const GoalsPage: React.FC<GoalsPageProps> = ({ profile }) => {
  const [goals, setGoals] = useState<GoalSchema[]>([]);
  const [feasibility, setFeasibility] = useState<GoalFeasibilityResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setLoading(true);
    fetchGoals(profile.profile_id)
      .then((res) => {
        setGoals(res.goals);
        setFeasibility(res.feasibility_evaluations);
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [profile?.profile_id]);

  const monthlyCapacity = profile?.monthly_investment_capacity_inr || 0;

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-amber-900/45 via-orange-900/35 to-rose-900/40 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40">
                Financial Goals & SIP Planner
              </span>
              <span className="px-3 py-1 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                Inflation-Adjusted
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Your Life Goals & Monthly SIP Roadmap
            </h1>
            <p className="text-base text-slate-200/90 max-w-2xl">
              See how much each goal will actually cost in the future after inflation, and whether your monthly savings can comfortably cover it.
            </p>
          </div>

          <div className="flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-slate-900/75 border border-amber-400/30 shrink-0">
            <Wallet className="w-6 h-6 text-amber-300" />
            <div>
              <span className="text-xs text-slate-300 block">Your Monthly SIP Budget</span>
              <span className="text-xl font-extrabold font-display text-white">
                ₹{monthlyCapacity.toLocaleString()}/mo
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="skeleton-box h-80" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <div className="glass-card p-10 text-center text-base text-slate-300">
          No financial goals found for this profile yet. Try switching to another profile in the top bar!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {goals.map((goal, idx) => {
            const evalRes = feasibility[idx] || null;
            const inflationRate = goal.inflation_assumption_percent || 6.0;
            const adjustedTarget =
              evalRes?.target_amount_inflation_adjusted ||
              goal.target_amount_inr * Math.pow(1 + inflationRate / 100, goal.horizon_years);

            const rMonthly = 0.11 / 12;
            const nMonths = Math.max(goal.horizon_years * 12, 1);
            const reqSIP =
              evalRes?.monthly_sip_required_baseline ||
              (adjustedTarget * rMonthly) / ((1 + rMonthly) * (Math.pow(1 + rMonthly, nMonths) - 1));

            const isFeasible = monthlyCapacity >= reqSIP;
            const capacityUsagePct =
              monthlyCapacity > 0 ? Math.min(100, Math.round((reqSIP / monthlyCapacity) * 100)) : 100;
            const accent = GOAL_ACCENTS[idx % GOAL_ACCENTS.length];

            return (
              <div key={goal.goal_id} className="glass-card-hover relative overflow-hidden p-6 space-y-5">
                <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${accent}`} />

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 pb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${accent} flex items-center justify-center text-white shadow-md`}>
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white capitalize">
                        {goal.goal_type.replace(/_/g, ' ')}
                      </h2>
                      <span className="text-xs text-slate-400">
                        Priority: <strong className="text-slate-200 capitalize">{goal.priority}</strong> • ID: {goal.goal_id}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-full border ${
                      isFeasible
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                        : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                    }`}
                  >
                    {isFeasible ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    {isFeasible ? 'Achievable' : 'Needs More SIP'}
                  </span>
                </div>

                {/* Targets Comparison */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-800/55 border border-slate-700/60">
                    <span className="text-xs font-semibold text-slate-400 block mb-1">Today's Cost</span>
                    <span className="text-xl font-extrabold font-display text-white">
                      ₹{(goal.target_amount_inr / 100000).toFixed(2)} L
                    </span>
                    <span className="text-xs text-slate-400 block mt-0.5">
                      ₹{goal.target_amount_inr.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-emerald-950/35 border border-emerald-400/30">
                    <span className="text-xs font-semibold text-emerald-200 block mb-1">
                      Future Cost ({inflationRate}% infl.)
                    </span>
                    <span className="text-xl font-extrabold font-display text-emerald-300">
                      ₹{(adjustedTarget / 100000).toFixed(2)} L
                    </span>
                    <span className="text-xs text-emerald-200/70 block mt-0.5">
                      ₹{Math.round(adjustedTarget).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Target Date & Horizon */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-200 px-1">
                  <span className="flex items-center gap-2 text-slate-300">
                    <Calendar className="w-4 h-4 text-sky-400" />
                    Target: <strong className="text-white">{goal.target_date}</strong>
                  </span>
                  <span className="flex items-center gap-2 text-slate-300">
                    <Clock className="w-4 h-4 text-amber-400" />
                    Time Left: <strong className="text-white">{goal.horizon_years} years</strong>
                  </span>
                </div>

                {/* SIP Affordability Visual Progress */}
                <div className="p-4 rounded-2xl bg-slate-800/70 border border-slate-700/70 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-white">Required Monthly SIP (11% avg):</span>
                    <span className="font-mono text-base font-extrabold text-sky-300">
                      ₹{Math.round(reqSIP).toLocaleString()} / mo
                    </span>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Share of your monthly budget</span>
                      <span className="font-semibold text-white">
                        {monthlyCapacity > 0 ? `${Math.round((reqSIP / monthlyCapacity) * 100)}%` : 'N/A'}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isFeasible
                            ? 'bg-gradient-to-r from-emerald-400 to-sky-400'
                            : 'bg-gradient-to-r from-amber-400 to-rose-500'
                        }`}
                        style={{ width: `${capacityUsagePct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-700/60 text-xs text-slate-300">
                    <div>
                      Safe (7%):{' '}
                      <strong className="font-mono text-slate-100">
                        ₹{Math.round(reqSIP * 1.15).toLocaleString()}
                      </strong>
                    </div>
                    <div className="text-right">
                      Growth (14.5%):{' '}
                      <strong className="font-mono text-emerald-300">
                        ₹{Math.round(reqSIP * 0.88).toLocaleString()}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Short Horizon Caution */}
                {goal.horizon_years <= 2 && (
                  <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-amber-950/40 border border-amber-400/40 text-sm text-amber-200">
                    <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-amber-400" />
                    <span>
                      Short timeline (≤ 2 years). Keep this money in safe liquid funds or FDs instead of volatile stocks.
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

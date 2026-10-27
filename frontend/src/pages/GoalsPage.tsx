import React, { useState, useEffect } from 'react';
import {
  Target,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Clock,
  ArrowUpRight,
  ShieldAlert
} from 'lucide-react';
import { FinancialProfile, GoalSchema, GoalFeasibilityResult } from '../types';
import { fetchGoals } from '../api';

interface GoalsPageProps {
  profile: FinancialProfile | null;
}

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
    <div className="space-y-6">
      {/* Title */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              Goal Feasibility & Scenarios
            </span>
            <span className="px-2 py-0.5 text-[10px] font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded-full">
              Inflation-Adjusted Modeling
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Goal Achievement Roadmap & Required SIP Allocation
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Evaluates inflation-adjusted future capital requirements against monthly investment capacity of ₹{monthlyCapacity.toLocaleString()}/month.
          </p>
        </div>
      </div>

      {/* Goals List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {goals.map((goal, idx) => {
          const evalRes = feasibility[idx] || null;
          // Calculate inflation adjusted target if not in evalRes
          const inflationRate = goal.inflation_assumption_percent || 6.0;
          const adjustedTarget = evalRes?.target_amount_inflation_adjusted || (goal.target_amount_inr * Math.pow(1 + inflationRate / 100, goal.horizon_years));
          
          // Monthly SIP baseline
          const rMonthly = 0.11 / 12;
          const nMonths = goal.horizon_years * 12;
          const reqSIP = evalRes?.monthly_sip_required_baseline || (adjustedTarget * rMonthly) / ((1 + rMonthly) * (Math.pow(1 + rMonthly, nMonths) - 1));
          
          const isFeasible = monthlyCapacity >= reqSIP;

          return (
            <div key={goal.goal_id} className="glass-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
                    <Target className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white capitalize">
                      {goal.goal_type.replace('_', ' ')}
                    </h2>
                    <span className="text-[10px] text-slate-400 font-mono">ID: {goal.goal_id} • Priority: {goal.priority}</span>
                  </div>
                </div>

                <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${
                  isFeasible
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                }`}>
                  {isFeasible ? 'Fully Achievable' : 'Requires Higher Allocation'}
                </span>
              </div>

              {/* Targets Comparison */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-800/40">
                  <span className="text-slate-400 block mb-1">Nominal Target</span>
                  <span className="text-base font-bold text-white">
                    ₹{(goal.target_amount_inr / 100000).toFixed(2)} Lakhs
                  </span>
                  <span className="text-[10px] text-slate-500 block">₹{goal.target_amount_inr.toLocaleString()}</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-800/40">
                  <span className="text-slate-400 block mb-1">Inflation-Adjusted Target</span>
                  <span className="text-base font-bold text-emerald-400">
                    ₹{(adjustedTarget / 100000).toFixed(2)} Lakhs
                  </span>
                  <span className="text-[10px] text-slate-500 block">At {inflationRate}% inflation</span>
                </div>
              </div>

              {/* Target Date & Horizon */}
              <div className="flex items-center justify-between text-xs text-slate-300 px-1">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Calendar className="w-3.5 h-3.5" /> Target Date: <strong className="text-slate-200">{goal.target_date}</strong>
                </span>
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Clock className="w-3.5 h-3.5" /> Horizon: <strong className="text-slate-200">{goal.horizon_years} years</strong>
                </span>
              </div>

              {/* Required SIP Scenarios */}
              <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/60 text-xs space-y-2">
                <div className="flex items-center justify-between text-slate-300">
                  <span className="font-medium">Required Monthly SIP (Baseline 11%):</span>
                  <span className="font-mono font-bold text-sky-400">₹{Math.round(reqSIP).toLocaleString()} / mo</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Conservative (7% return):</span>
                  <span className="font-mono">₹{Math.round(reqSIP * 1.15).toLocaleString()} / mo</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Optimistic (14.5% return):</span>
                  <span className="font-mono">₹{Math.round(reqSIP * 0.88).toLocaleString()} / mo</span>
                </div>
              </div>

              {/* Recommendations */}
              {goal.horizon_years <= 2 && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span>
                    Short investment horizon (≤ 2 years). Capital should be allocated to capital-preservation liquid debt instruments rather than equities.
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

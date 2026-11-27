import React, { useState, useEffect } from 'react';
import {
  PieChart as PieIcon,
  Sliders,
  RefreshCw,
  BarChart2,
  Sparkles
} from 'lucide-react';
import { FinancialProfile, PortfolioAnalysisResponse, OptimizationResult } from '../types';
import { analyzePortfolio, optimizePortfolio } from '../api';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  BarChart,
  Bar
} from 'recharts';

interface PortfolioPageProps {
  profile: FinancialProfile | null;
}

const COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee', '#818cf8', '#2dd4bf', '#fb7185', '#a3e635'];

export const PortfolioPage: React.FC<PortfolioPageProps> = ({ profile }) => {
  const [analysis, setAnalysis] = useState<PortfolioAnalysisResponse | null>(null);
  const [optimization, setOptimization] = useState<OptimizationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [optLoading, setOptLoading] = useState(false);

  // Optimizer inputs
  const [objective, setObjective] = useState('max_sharpe');
  const [maxWeight, setMaxWeight] = useState(35);
  const [rebalancingCost, setRebalancingCost] = useState(0.2);

  useEffect(() => {
    if (!profile) return;
    loadPortfolioData();
  }, [profile?.profile_id]);

  const loadPortfolioData = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const res = await analyzePortfolio({
        profile_id: profile.profile_id,
        risk_tolerance: profile.risk_tolerance,
        monthly_investment_capacity: profile.monthly_investment_capacity_inr,
        investment_horizon_years: profile.investment_horizon_years
      });
      setAnalysis(res);
      if (res.optimization) {
        setOptimization(res.optimization);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleRunOptimizer = async () => {
    if (!profile) return;
    setOptLoading(true);
    try {
      const res = await optimizePortfolio({
        profile_id: profile.profile_id,
        target_objective: objective,
        max_weight_percent: maxWeight,
        rebalancing_transaction_cost_percent: rebalancingCost
      });
      setOptimization(res);
    } catch (e) {
      console.error(e);
    } finally {
      setOptLoading(false);
    }
  };

  const metrics = analysis?.metrics;
  const allocations = metrics?.asset_allocations || [];

  const pieData = allocations.map((a) => ({
    name: a.asset_code.replace('SYN_', '').replace(/_/g, ' '),
    value: a.current_value,
    percent: a.weight_percent
  }));

  const comparisonData = optimization?.allocations.slice(0, 8).map((alloc) => ({
    asset: alloc.asset_code.replace('SYN_', '').replace(/_/g, ' '),
    current: alloc.current_weight_percent,
    target: alloc.target_weight_percent,
    action: alloc.action
  })) || [];

  const scenarioData: any[] = [];
  if (analysis?.scenarios && analysis.scenarios.length > 0) {
    const horizon = analysis.scenarios[0].yearly_trajectory.length;
    for (let yr = 0; yr < horizon; yr++) {
      const entry: any = { year: `Yr ${yr + 1}` };
      analysis.scenarios.forEach((s) => {
        if (s.yearly_trajectory[yr]) {
          entry[s.scenario_name] = Math.round(s.yearly_trajectory[yr].wealth / 100000);
        }
      });
      scenarioData.push(entry);
    }
  }

  return (
    <div className="space-y-7">
      {/* Page Title */}
      <div className="relative overflow-hidden rounded-3xl border border-fuchsia-400/30 bg-gradient-to-br from-violet-900/50 via-indigo-900/45 to-fuchsia-900/40 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/40">
                Agent 2 • Portfolio Specialist
              </span>
              <span className="px-3 py-1 text-xs font-semibold rounded-full bg-violet-500/20 text-violet-200 border border-violet-400/30">
                Smart Markowitz Optimizer
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Portfolio Mix, Risk & Smart Optimization
            </h1>
            <p className="text-base text-slate-200/90 max-w-2xl">
              See how your money is split across assets, tune risk limits with sliders, and visualize future wealth growth scenarios.
            </p>
          </div>

          <button
            onClick={loadPortfolioData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900/75 hover:bg-slate-800 text-sm font-semibold text-white border border-slate-600/80 transition-all self-start md:self-auto"
          >
            <RefreshCw className={`w-4 h-4 text-sky-400 ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      {metrics ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="glass-card-hover p-5 text-center border-t-4 border-t-sky-400">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide block mb-1">Total Value</span>
            <span className="text-2xl font-extrabold font-display text-white">
              ₹{(metrics.total_portfolio_value / 100000).toFixed(2)} L
            </span>
            <span className="text-xs text-slate-400 block mt-1">
              ₹{metrics.total_portfolio_value.toLocaleString()}
            </span>
          </div>
          <div className="glass-card-hover p-5 text-center border-t-4 border-t-emerald-400">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide block mb-1">Annual Return</span>
            <span className="text-2xl font-extrabold font-display text-emerald-300">
              {metrics.annualized_return_percent}%
            </span>
            <span className="text-xs text-slate-400 block mt-1">Historical average</span>
          </div>
          <div className="glass-card-hover p-5 text-center border-t-4 border-t-amber-400">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide block mb-1">Volatility</span>
            <span className="text-2xl font-extrabold font-display text-amber-300">
              {metrics.annualized_volatility_percent}%
            </span>
            <span className="text-xs text-slate-400 block mt-1">Price ups & downs</span>
          </div>
          <div className="glass-card-hover p-5 text-center border-t-4 border-t-violet-400">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide block mb-1">Sharpe Ratio</span>
            <span className="text-2xl font-extrabold font-display text-violet-300">
              {metrics.sharpe_ratio}
            </span>
            <span className="text-xs text-slate-400 block mt-1">Return per unit risk</span>
          </div>
          <div className="glass-card-hover p-5 text-center border-t-4 border-t-rose-400 col-span-2 lg:col-span-1">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide block mb-1">Max Drawdown</span>
            <span className="text-2xl font-extrabold font-display text-rose-300">
              {metrics.max_drawdown_percent}%
            </span>
            <span className="text-xs text-slate-400 block mt-1">Worst past drop</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton-box h-28" />
          ))}
        </div>
      )}

      {/* Holdings & Allocation Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Donut Chart */}
        <div className="lg:col-span-5 glass-card p-6">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <PieIcon className="w-5 h-5 text-sky-400" /> Current Holdings Split
          </h2>
          <div className="h-64 flex items-center justify-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={96}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number) => `₹${val.toLocaleString()}`}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#38bdf8',
                      borderRadius: '12px',
                      fontSize: '14px',
                      color: '#fff'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="skeleton-box w-48 h-48 rounded-full" />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4 max-h-48 overflow-y-auto pr-1">
            {allocations.map((a, i) => (
              <div
                key={a.asset_code}
                className="flex items-center gap-2.5 text-sm py-1.5 px-2.5 rounded-xl bg-slate-800/45"
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: COLORS[i % COLORS.length] }}
                />
                <span className="text-slate-200 font-medium truncate">
                  {a.asset_code.replace('SYN_', '').replace(/_/g, ' ')}
                </span>
                <span className="ml-auto font-mono font-bold text-white shrink-0">
                  {a.weight_percent}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* MVO Optimization Controls & Comparison */}
        <div className="lg:col-span-7 glass-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-700/70 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Sliders className="w-5 h-5 text-emerald-400" /> Smart Portfolio Optimizer
              </h2>
              <span className="text-sm text-slate-300">
                Adjust limits below to rebalance for better risk-adjusted returns
              </span>
            </div>
            <button
              onClick={handleRunOptimizer}
              disabled={optLoading}
              className="btn-emerald self-start sm:self-auto"
            >
              <Sparkles className="w-4 h-4" />
              {optLoading ? 'Optimizing...' : 'Optimize Now'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-sm text-slate-200 font-semibold block mb-1.5">Goal</label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="input-field text-sm"
              >
                <option value="max_sharpe">Maximize Return / Risk</option>
                <option value="min_volatility">Minimize Risk</option>
              </select>
            </div>
            <div>
              <label className="text-sm text-slate-200 font-semibold block mb-1.5">
                Max Per Asset: <span className="text-sky-300">{maxWeight}%</span>
              </label>
              <input
                type="range"
                min="20"
                max="50"
                value={maxWeight}
                onChange={(e) => setMaxWeight(Number(e.target.value))}
                className="w-full mt-2.5 h-2.5 rounded-lg cursor-pointer accent-fuchsia-500"
              />
            </div>
            <div>
              <label className="text-sm text-slate-200 font-semibold block mb-1.5">
                Trade Cost (%)
              </label>
              <input
                type="number"
                step="0.05"
                value={rebalancingCost}
                onChange={(e) => setRebalancingCost(Number(e.target.value))}
                className="input-field font-mono text-sm"
              />
            </div>
          </div>

          {/* Current vs Target Weights Comparison Chart */}
          {comparisonData.length > 0 && (
            <div className="space-y-4 pt-2">
              <span className="text-sm font-bold text-slate-200 block">
                Current vs Optimized Allocation (%)
              </span>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 10, right: 12, left: -12, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="asset" stroke="#cbd5e1" fontSize={12} angle={-22} textAnchor="end" />
                    <YAxis stroke="#cbd5e1" fontSize={12} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#a855f7',
                        borderRadius: '12px',
                        fontSize: '14px',
                        color: '#fff'
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '13px', paddingTop: '12px' }} />
                    <Bar dataKey="current" name="Current %" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="target" name="Optimized %" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {optimization && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-700/60">
                  <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-400/25 text-center">
                    <span className="text-xs text-slate-300 block">Optimized Sharpe</span>
                    <strong className="text-lg font-display text-sky-300">
                      {optimization.expected_sharpe_ratio}
                    </strong>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-center">
                    <span className="text-xs text-slate-300 block">Expected Return</span>
                    <strong className="text-lg font-display text-emerald-300">
                      {optimization.expected_annual_return_percent}%
                    </strong>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 text-center">
                    <span className="text-xs text-slate-300 block">Est. Rebalance Cost</span>
                    <strong className="text-lg font-display text-amber-300">
                      ₹{optimization.estimated_transaction_cost.toLocaleString()}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Hypothetical Scenarios Trajectory */}
      {scenarioData.length > 0 && (
        <div className="glass-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-sky-400" /> Projected Wealth Growth (₹ in Lakhs)
              </h2>
              <span className="text-sm text-slate-300">
                Comparing Conservative (7%), Baseline (11%), and Optimistic (14.5%) compounding paths
              </span>
            </div>
            <span className="text-xs text-amber-200 bg-amber-500/15 px-3 py-1.5 rounded-full border border-amber-400/30 font-semibold">
              Simulation Only • No Guaranteed Returns
            </span>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={scenarioData} margin={{ top: 10, right: 20, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="year" stroke="#cbd5e1" fontSize={13} />
                <YAxis stroke="#cbd5e1" fontSize={13} unit="L" />
                <Tooltip
                  formatter={(val: number) => `₹${val} Lakhs`}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#38bdf8',
                    borderRadius: '12px',
                    fontSize: '14px',
                    color: '#fff'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '13px', paddingTop: '10px' }} />
                <Line type="monotone" dataKey="Conservative" stroke="#fbbf24" strokeWidth={3} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="Baseline" stroke="#38bdf8" strokeWidth={3.5} dot={{ r: 5 }} />
                <Line type="monotone" dataKey="Optimistic" stroke="#34d399" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

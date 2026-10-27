import React, { useState, useEffect } from 'react';
import {
  PieChart as PieIcon,
  TrendingUp,
  Sliders,
  Shield,
  Layers,
  ArrowRight,
  AlertCircle,
  RefreshCw,
  BarChart2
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

const COLORS = ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#6366f1', '#14b8a6', '#f43f5e', '#84cc16'];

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

  // Rebalancing comparison data for BarChart
  const comparisonData = optimization?.allocations.slice(0, 8).map((alloc) => ({
    asset: alloc.asset_code.replace('SYN_', ''),
    current: alloc.current_weight_percent,
    target: alloc.target_weight_percent,
    action: alloc.action
  })) || [];

  // Scenarios trajectory chart data
  const scenarioData: any[] = [];
  if (analysis?.scenarios && analysis.scenarios.length > 0) {
    const horizon = analysis.scenarios[0].yearly_trajectory.length;
    for (let yr = 0; yr < horizon; yr++) {
      const entry: any = { year: `Yr ${yr + 1}` };
      analysis.scenarios.forEach((s) => {
        if (s.yearly_trajectory[yr]) {
          entry[s.scenario_name] = Math.round(s.yearly_trajectory[yr].wealth / 100000); // In Lakhs
        }
      });
      scenarioData.push(entry);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-sky-400 uppercase tracking-wider">
              Agent 2: Portfolio Specialist
            </span>
            <span className="px-2 py-0.5 text-[10px] font-medium bg-sky-500/10 text-sky-300 border border-sky-500/20 rounded-full">
              Markowitz Mean-Variance Optimizer (SciPy)
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Asset Allocation, Quantitative Risk & Portfolio Optimization
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Empirical historical returns, volatility, drawdown analysis, and constrained optimization across asset classes.
          </p>
        </div>

        <button
          onClick={loadPortfolioData}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 border border-slate-700 self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Metrics
        </button>
      </div>

      {/* Metrics Row */}
      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="glass-card p-4 text-center">
            <span className="text-[11px] text-slate-400 block mb-1">Total Value</span>
            <span className="text-lg font-bold text-white">₹{(metrics.total_portfolio_value / 100000).toFixed(2)} L</span>
            <span className="text-[10px] text-slate-500 block mt-0.5">₹{metrics.total_portfolio_value.toLocaleString()}</span>
          </div>
          <div className="glass-card p-4 text-center">
            <span className="text-[11px] text-slate-400 block mb-1">Annualized Return</span>
            <span className="text-lg font-bold text-emerald-400">{metrics.annualized_return_percent}%</span>
            <span className="text-[10px] text-slate-500 block mt-0.5">252 trading sessions</span>
          </div>
          <div className="glass-card p-4 text-center">
            <span className="text-[11px] text-slate-400 block mb-1">Annual Volatility</span>
            <span className="text-lg font-bold text-amber-400">{metrics.annualized_volatility_percent}%</span>
            <span className="text-[10px] text-slate-500 block mt-0.5">Historical dispersion</span>
          </div>
          <div className="glass-card p-4 text-center">
            <span className="text-[11px] text-slate-400 block mb-1">Sharpe Ratio</span>
            <span className="text-lg font-bold text-sky-400">{metrics.sharpe_ratio}</span>
            <span className="text-[10px] text-slate-500 block mt-0.5">Risk-free: 6.5%</span>
          </div>
          <div className="glass-card p-4 text-center col-span-2 md:col-span-1">
            <span className="text-[11px] text-slate-400 block mb-1">Max Drawdown</span>
            <span className="text-lg font-bold text-rose-400">{metrics.max_drawdown_percent}%</span>
            <span className="text-[10px] text-slate-500 block mt-0.5">Peak-to-trough</span>
          </div>
        </div>
      )}

      {/* Holdings & Allocation Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Donut Chart */}
        <div className="lg:col-span-5 glass-card p-6">
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <PieIcon className="w-4 h-4 text-sky-400" /> Current Allocation Weights
          </h2>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: number) => `₹${val.toLocaleString()}`}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-2 max-h-40 overflow-y-auto pr-1">
            {allocations.map((a, i) => (
              <div key={a.asset_code} className="flex items-center gap-2 text-xs py-1">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-slate-300 truncate">{a.asset_code.replace('SYN_', '')}</span>
                <span className="ml-auto font-mono text-slate-400">{a.weight_percent}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* MVO Optimization Controls & Comparison */}
        <div className="lg:col-span-7 glass-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" /> Mean-Variance Optimizer (Agent 2)
              </h2>
              <span className="text-xs text-slate-400">Explicit bounds and turnover transaction cost model</span>
            </div>
            <button
              onClick={handleRunOptimizer}
              disabled={optLoading}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-semibold text-xs rounded-xl shadow-md transition-all self-start sm:self-auto disabled:opacity-50"
            >
              {optLoading ? 'Optimizing SLSQP...' : 'Run Optimization'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-slate-300 font-medium block mb-1">Target Objective</label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none"
              >
                <option value="max_sharpe">Maximize Sharpe Ratio</option>
                <option value="min_volatility">Minimize Volatility</option>
              </select>
            </div>
            <div>
              <label className="text-slate-300 font-medium block mb-1">Max Single Asset Weight ({maxWeight}%)</label>
              <input
                type="range"
                min="20"
                max="50"
                value={maxWeight}
                onChange={(e) => setMaxWeight(Number(e.target.value))}
                className="w-full cursor-pointer accent-sky-500"
              />
            </div>
            <div>
              <label className="text-slate-300 font-medium block mb-1">Rebalancing Cost ({rebalancingCost}%)</label>
              <input
                type="number"
                step="0.05"
                value={rebalancingCost}
                onChange={(e) => setRebalancingCost(Number(e.target.value))}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono focus:outline-none"
              >
              </input>
            </div>
          </div>

          {/* Current vs Target Weights Comparison Chart */}
          {comparisonData.length > 0 && (
            <div className="space-y-2 pt-2">
              <span className="text-xs font-semibold text-slate-300 block">
                Current Allocation vs Proposed Markowitz Optimal Weights (%)
              </span>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="asset" stroke="#64748b" fontSize={10} angle={-30} textAnchor="end" />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                    <Bar dataKey="current" name="Current %" fill="#64748b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="target" name="Optimized %" fill="#0284c7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {optimization && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-2 border-t border-slate-800 text-slate-300">
                  <div>
                    <span className="text-slate-400">Optimized Sharpe: </span>
                    <strong className="text-sky-400">{optimization.expected_sharpe_ratio}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Exp. Return: </span>
                    <strong className="text-emerald-400">{optimization.expected_annual_return_percent}%</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Est. Rebalance Cost: </span>
                    <strong className="text-amber-400">₹{optimization.estimated_transaction_cost.toLocaleString()}</strong>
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
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-sky-400" /> Wealth Accumulation Scenarios (₹ in Lakhs)
              </h2>
              <span className="text-xs text-slate-400">
                Conservative (7.0%), Baseline (11.0%), and Optimistic (14.5%) compounding projections
              </span>
            </div>
            <span className="text-[10px] text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20 font-medium">
              Simulation Only • No Guaranteed Returns
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={scenarioData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="year" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} unit="L" />
                <Tooltip
                  formatter={(val: number) => `₹${val} Lakhs`}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Line type="monotone" dataKey="Conservative" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Baseline" stroke="#0284c7" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="Optimistic" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

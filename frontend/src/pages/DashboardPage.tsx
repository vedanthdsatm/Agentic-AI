import React, { useEffect, useState } from 'react';
import {
  Wallet,
  TrendingUp,
  Receipt,
  ShieldAlert,
  ArrowRight,
  Bot,
  Activity,
  Layers,
  Sparkles,
  FileCheck
} from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { FinancialProfile, PortfolioAnalysisResponse, TaxAnalysisResponse } from '../types';
import { analyzePortfolio, analyzeTax, fetchRecentRuns } from '../api';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface DashboardPageProps {
  profile: FinancialProfile | null;
  onNavigate: (tab: string) => void;
}

const COLORS = ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#6366f1'];

export const DashboardPage: React.FC<DashboardPageProps> = ({ profile, onNavigate }) => {
  const [portfolioData, setPortfolioData] = useState<PortfolioAnalysisResponse | null>(null);
  const [taxData, setTaxData] = useState<TaxAnalysisResponse | null>(null);
  const [recentRuns, setRecentRuns] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setLoading(true);

    Promise.allSettled([
      analyzePortfolio({ profile_id: profile.profile_id }),
      analyzeTax({
        profile_id: profile.profile_id,
        annual_salary_or_business_income: profile.annual_salary_or_business_income_inr,
        tax_year: profile.tax_year_requested,
        employment_type: profile.employment_type
      }),
      fetchRecentRuns()
    ]).then(([portRes, taxRes, runsRes]) => {
      if (portRes.status === 'fulfilled') setPortfolioData(portRes.value);
      if (taxRes.status === 'fulfilled') setTaxData(taxRes.value);
      if (runsRes.status === 'fulfilled') setRecentRuns(runsRes.value.runs || []);
      setLoading(false);
    });
  }, [profile?.profile_id]);

  if (!profile) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-400">
        Loading financial profile data...
      </div>
    );
  }

  const chartData = portfolioData?.metrics?.asset_allocations.map((a) => ({
    name: a.asset_code.replace('SYN_', '').replace(/_/g, ' '),
    value: a.current_value
  })) || [];

  return (
    <div className="space-y-6">
      {/* Top Welcome & Quick Actions */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-sky-400 uppercase tracking-wider">
              Profile Overview
            </span>
            <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              ID: {profile.profile_id}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Financial Health & Advisory Command Center
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Age {profile.age} • {profile.employment_type.replace('_', ' ')} • Risk: <span className="text-sky-300 font-medium capitalize">{profile.risk_tolerance}</span> • Goal: <span className="text-emerald-300 font-medium capitalize">{profile.primary_goal.replace('_', ' ')}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('advisory')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-sky-500/20 transition-all hover:scale-105"
          >
            <Sparkles className="w-4 h-4" />
            Launch AI Advisory (Agent 3)
          </button>
        </div>
      </div>

      {/* Primary Financial Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Gross Annual Income"
          value={`₹${(profile.annual_salary_or_business_income_inr / 100000).toFixed(2)} L`}
          subtitle={`₹${profile.annual_salary_or_business_income_inr.toLocaleString()} / year`}
          icon={Wallet}
          badge="Verified"
          badgeColor="emerald"
        />
        <StatCard
          title="Monthly Investment Capacity"
          value={`₹${profile.monthly_investment_capacity_inr.toLocaleString()}`}
          subtitle={`Living Expenses: ₹${profile.monthly_expenses_inr.toLocaleString()}/mo`}
          icon={TrendingUp}
          badge="Deployable"
          badgeColor="sky"
        />
        <StatCard
          title="Total Portfolio Value"
          value={portfolioData?.metrics ? `₹${(portfolioData.metrics.total_portfolio_value / 100000).toFixed(2)} L` : 'Loading...'}
          subtitle={portfolioData?.metrics ? `Sharpe: ${portfolioData.metrics.sharpe_ratio} | Vol: ${portfolioData.metrics.annualized_volatility_percent}%` : 'Historical simulation'}
          icon={Layers}
          badge="Agent 2"
          badgeColor="indigo"
        />
        <StatCard
          title="Optimal Tax Regime"
          value={taxData?.comparison?.recommended_regime?.toUpperCase() || 'COMPARING...'}
          subtitle={taxData?.comparison ? `Saves ₹${taxData.comparison.tax_savings_with_recommended.toLocaleString()} vs alternative` : 'Verified Sec 115BAC'}
          icon={Receipt}
          badge="Agent 1"
          badgeColor="amber"
        />
      </div>

      {/* Main Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Current Asset Allocation */}
        <div className="glass-card p-6 lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-400" /> Current Asset Allocation
            </h2>
            <button
              onClick={() => onNavigate('portfolio')}
              className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1 font-medium"
            >
              Analyze <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="h-56 relative flex items-center justify-center">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {chartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number) => `₹${val.toLocaleString()}`}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-slate-500">Loading portfolio distribution...</div>
            )}
          </div>

          <div className="space-y-1.5 mt-2 max-h-36 overflow-y-auto pr-1">
            {portfolioData?.metrics?.asset_allocations.slice(0, 4).map((alloc, idx) => (
              <div key={alloc.asset_code} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/60">
                <div className="flex items-center gap-2 truncate">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span className="text-slate-300 truncate">{alloc.asset_code.replace('SYN_', '')}</span>
                </div>
                <div className="font-semibold text-slate-200 shrink-0">
                  {alloc.weight_percent}% (₹{alloc.current_value.toLocaleString()})
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tax & Risk Overview */}
        <div className="glass-card p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-400" /> Tax & Risk Optimization Status
            </h2>
            <button
              onClick={() => onNavigate('tax')}
              className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-medium"
            >
              Tax Planner <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {taxData?.comparison && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className={`p-4 rounded-xl border ${taxData.comparison.recommended_regime === 'new' ? 'bg-sky-950/40 border-sky-500/40' : 'bg-slate-800/40 border-slate-700/60'}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-sky-400 uppercase">New Tax Regime</span>
                  {taxData.comparison.recommended_regime === 'new' && (
                    <span className="px-2 py-0.5 text-[10px] bg-sky-500/20 text-sky-300 rounded-full font-bold">Recommended</span>
                  )}
                </div>
                <div className="text-xl font-bold text-white">
                  ₹{taxData.comparison.new_regime?.total_tax_payable.toLocaleString() || 0}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Effective rate: {taxData.comparison.new_regime?.effective_tax_rate_percent}% • Std. Deduction: ₹75,000
                </div>
              </div>

              <div className={`p-4 rounded-xl border ${taxData.comparison.recommended_regime === 'old' ? 'bg-emerald-950/40 border-emerald-500/40' : 'bg-slate-800/40 border-slate-700/60'}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-emerald-400 uppercase">Old Tax Regime</span>
                  {taxData.comparison.recommended_regime === 'old' && (
                    <span className="px-2 py-0.5 text-[10px] bg-emerald-500/20 text-emerald-300 rounded-full font-bold">Recommended</span>
                  )}
                </div>
                <div className="text-xl font-bold text-white">
                  ₹{taxData.comparison.old_regime?.total_tax_payable.toLocaleString() || 0}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Effective rate: {taxData.comparison.old_regime?.effective_tax_rate_percent}% • Total Deductions: ₹{taxData.comparison.old_regime?.total_deductions.toLocaleString()}
                </div>
              </div>
            </div>
          )}

          {/* Portfolio Risk Quick Indicators */}
          <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/60">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Portfolio Downside & Resilience Metrics
            </span>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <span className="text-[11px] text-slate-400 block">Annualized Return</span>
                <span className="text-sm font-bold text-emerald-400">
                  {portfolioData?.metrics?.annualized_return_percent}%
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">Max Drawdown</span>
                <span className="text-sm font-bold text-rose-400">
                  {portfolioData?.metrics?.max_drawdown_percent}%
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">Beta to Benchmark</span>
                <span className="text-sm font-bold text-sky-400">
                  {portfolioData?.metrics?.beta_to_benchmark || 1.0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Agent Runs Table */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-semibold text-white">Recent Advisory Runs (Agent 3 Coordinator)</h2>
          </div>
          <button
            onClick={() => onNavigate('advisory')}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
          >
            Run New Planning Query →
          </button>
        </div>

        {recentRuns.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-slate-300">
              <thead className="text-[11px] uppercase bg-slate-800/80 text-slate-400 border-b border-slate-700">
                <tr>
                  <th className="py-2.5 px-3">Run ID</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Agent Routing</th>
                  <th className="py-2.5 px-3">Executive Summary</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {recentRuns.map((run) => (
                  <tr key={run.run_id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-semibold text-sky-400">{run.run_id}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        run.status === 'success' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}>
                        {run.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">
                      {run.routing?.run_tax_agent && run.routing?.run_portfolio_agent
                        ? 'Agents 1 & 2'
                        : run.routing?.run_tax_agent
                        ? 'Agent 1 (Tax)'
                        : 'Agent 2 (Portfolio)'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 truncate max-w-xs">
                      {run.executive_summary || 'Integrated planning report generated.'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => onNavigate('reports')}
                        className="text-sky-400 hover:text-sky-300 font-medium inline-flex items-center gap-1"
                      >
                        <FileCheck className="w-3.5 h-3.5" /> View PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-6 text-slate-500 text-xs">
            No advisory runs executed yet. Go to <span className="text-sky-400 font-medium cursor-pointer" onClick={() => onNavigate('advisory')}>AI Advisory</span> to initiate the first coordinated plan.
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import {
  Wallet,
  TrendingUp,
  Receipt,
  ArrowRight,
  Activity,
  Layers,
  Sparkles,
  FileCheck,
  Target,
  PieChart as PieIcon
} from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { FinancialProfile, PortfolioAnalysisResponse, TaxAnalysisResponse } from '../types';
import { analyzePortfolio, analyzeTax, fetchRecentRuns } from '../api';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface DashboardPageProps {
  profile: FinancialProfile | null;
  onNavigate: (tab: string) => void;
}

const COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee', '#fb7185'];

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
      <div className="space-y-6">
        <div className="skeleton-box h-36 w-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-box h-36" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="skeleton-box h-80 lg:col-span-1" />
          <div className="skeleton-box h-80 lg:col-span-2" />
        </div>
      </div>
    );
  }

  const chartData = portfolioData?.metrics?.asset_allocations.map((a) => ({
    name: a.asset_code.replace('SYN_', '').replace(/_/g, ' '),
    value: a.current_value
  })) || [];

  const quickShortcuts = [
    {
      tab: 'tax',
      title: 'Compare Taxes',
      desc: 'New vs Old Regime savings',
      icon: Receipt,
      gradient: 'from-emerald-500/20 to-teal-500/10 border-emerald-400/30 hover:border-emerald-400/70',
      iconColor: 'text-emerald-300',
    },
    {
      tab: 'portfolio',
      title: 'Optimize Portfolio',
      desc: 'Balance risk & returns',
      icon: PieIcon,
      gradient: 'from-violet-500/20 to-fuchsia-500/10 border-fuchsia-400/30 hover:border-fuchsia-400/70',
      iconColor: 'text-fuchsia-300',
    },
    {
      tab: 'goals',
      title: 'Check Goals & SIP',
      desc: 'Track target milestones',
      icon: Target,
      gradient: 'from-amber-500/20 to-orange-500/10 border-amber-400/30 hover:border-amber-400/70',
      iconColor: 'text-amber-300',
    },
  ];

  return (
    <div className="space-y-7">
      {/* Vibrant Hero Welcome Card */}
      <div className="relative overflow-hidden rounded-3xl border border-sky-400/30 bg-gradient-to-br from-sky-900/50 via-indigo-900/45 to-fuchsia-900/40 p-6 sm:p-8 shadow-2xl shadow-indigo-950/50">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-fuchsia-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-sky-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-sky-500/20 text-sky-200 border border-sky-400/40">
                Profile {profile.profile_id}
              </span>
              <span className="px-3 py-1 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 capitalize">
                {profile.risk_tolerance} Risk
              </span>
              <span className="px-3 py-1 text-xs font-semibold rounded-full bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/40 capitalize">
                Goal: {profile.primary_goal.replace(/_/g, ' ')}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Your Financial Command Center
            </h1>
            <p className="text-base text-slate-200/90 max-w-2xl">
              Age <strong className="text-white">{profile.age}</strong> •{' '}
              <span className="capitalize">{profile.employment_type.replace(/_/g, ' ')}</span> •{' '}
              Everything you need for smarter tax savings, balanced investments, and goal planning in one view.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button onClick={() => onNavigate('advisory')} className="btn-primary">
              <Sparkles className="w-5 h-5" />
              Ask AI Advisor
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Primary Financial Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Gross Annual Income"
          value={`₹${(profile.annual_salary_or_business_income_inr / 100000).toFixed(2)} L`}
          subtitle={`₹${profile.annual_salary_or_business_income_inr.toLocaleString()} per year`}
          icon={Wallet}
          badge="Income"
          badgeColor="emerald"
        />
        <StatCard
          title="Monthly Investable"
          value={`₹${profile.monthly_investment_capacity_inr.toLocaleString()}`}
          subtitle={`Expenses: ₹${profile.monthly_expenses_inr.toLocaleString()}/mo`}
          icon={TrendingUp}
          badge="SIP Ready"
          badgeColor="sky"
        />
        <StatCard
          title="Portfolio Value"
          value={
            loading || !portfolioData?.metrics
              ? '...'
              : `₹${(portfolioData.metrics.total_portfolio_value / 100000).toFixed(2)} L`
          }
          subtitle={
            portfolioData?.metrics
              ? `Return: ${portfolioData.metrics.annualized_return_percent}% • Sharpe: ${portfolioData.metrics.sharpe_ratio}`
              : 'Calculating portfolio...'
          }
          icon={Layers}
          badge="Agent 2"
          badgeColor="indigo"
        />
        <StatCard
          title="Best Tax Regime"
          value={
            loading || !taxData?.comparison
              ? '...'
              : `${taxData.comparison.recommended_regime?.toUpperCase()} Regime`
          }
          subtitle={
            taxData?.comparison
              ? `Saves ₹${taxData.comparison.tax_savings_with_recommended.toLocaleString()} / yr`
              : 'Comparing slabs...'
          }
          icon={Receipt}
          badge="Agent 1"
          badgeColor="amber"
        />
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {quickShortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              onClick={() => onNavigate(item.tab)}
              className={`group text-left p-5 rounded-2xl bg-gradient-to-br border transition-all duration-200 hover:-translate-y-0.5 shadow-lg ${item.gradient}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-slate-900/70 border border-white/10 flex items-center justify-center">
                    <Icon className={`w-5 h-5 ${item.iconColor}`} />
                  </div>
                  <div>
                    <div className="font-display font-bold text-base text-white">{item.title}</div>
                    <div className="text-sm text-slate-300">{item.desc}</div>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Current Asset Allocation */}
        <div className="glass-card p-6 lg:col-span-1 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-sky-400" /> Asset Mix
            </h2>
            <button
              onClick={() => onNavigate('portfolio')}
              className="text-sm text-sky-300 hover:text-sky-200 flex items-center gap-1 font-semibold"
            >
              Explore <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="h-60 relative flex items-center justify-center">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {chartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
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
              <div className="skeleton-box w-44 h-44 rounded-full" />
            )}
          </div>

          <div className="space-y-2.5 mt-3 max-h-44 overflow-y-auto pr-1">
            {portfolioData?.metrics?.asset_allocations.slice(0, 5).map((alloc, idx) => (
              <div
                key={alloc.asset_code}
                className="flex items-center justify-between text-sm py-1.5 px-2.5 rounded-xl bg-slate-800/40"
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                  />
                  <span className="text-slate-200 font-medium truncate">
                    {alloc.asset_code.replace('SYN_', '').replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="font-semibold text-white shrink-0 ml-2">
                  {alloc.weight_percent}%
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tax & Risk Overview */}
        <div className="glass-card p-6 lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Receipt className="w-5 h-5 text-emerald-400" /> Tax & Portfolio Health Snapshot
            </h2>
            <button
              onClick={() => onNavigate('tax')}
              className="text-sm text-emerald-300 hover:text-emerald-200 flex items-center gap-1 font-semibold"
            >
              Open Tax Planner <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {taxData?.comparison ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                className={`p-5 rounded-2xl border transition-all ${
                  taxData.comparison.recommended_regime === 'new'
                    ? 'bg-gradient-to-br from-sky-900/50 to-cyan-950/50 border-sky-400/60 shadow-lg shadow-sky-500/10'
                    : 'bg-slate-800/50 border-slate-700/70'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-sky-300 uppercase tracking-wide">
                    New Tax Regime
                  </span>
                  {taxData.comparison.recommended_regime === 'new' && (
                    <span className="px-2.5 py-0.5 text-xs bg-sky-500/25 text-sky-200 border border-sky-400/40 rounded-full font-bold">
                      Best Choice
                    </span>
                  )}
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold font-display text-white">
                  ₹{taxData.comparison.new_regime?.total_tax_payable.toLocaleString() || 0}
                </div>
                <div className="text-sm text-slate-300 mt-1.5">
                  Effective rate: <strong className="text-white">{taxData.comparison.new_regime?.effective_tax_rate_percent}%</strong> • Std. Deduction: ₹75,000
                </div>
              </div>

              <div
                className={`p-5 rounded-2xl border transition-all ${
                  taxData.comparison.recommended_regime === 'old'
                    ? 'bg-gradient-to-br from-emerald-900/50 to-teal-950/50 border-emerald-400/60 shadow-lg shadow-emerald-500/10'
                    : 'bg-slate-800/50 border-slate-700/70'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-emerald-300 uppercase tracking-wide">
                    Old Tax Regime
                  </span>
                  {taxData.comparison.recommended_regime === 'old' && (
                    <span className="px-2.5 py-0.5 text-xs bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 rounded-full font-bold">
                      Best Choice
                    </span>
                  )}
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold font-display text-white">
                  ₹{taxData.comparison.old_regime?.total_tax_payable.toLocaleString() || 0}
                </div>
                <div className="text-sm text-slate-300 mt-1.5">
                  Effective rate: <strong className="text-white">{taxData.comparison.old_regime?.effective_tax_rate_percent}%</strong> • Deductions: ₹{taxData.comparison.old_regime?.total_deductions.toLocaleString()}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="skeleton-box h-32" />
              <div className="skeleton-box h-32" />
            </div>
          )}

          {/* Portfolio Risk Quick Indicators */}
          <div className="p-5 rounded-2xl bg-slate-800/50 border border-slate-700/70">
            <span className="text-sm font-bold text-slate-200 block mb-3">
              Portfolio Growth & Risk Check
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-center">
                <span className="text-xs font-semibold text-emerald-200 block">Annual Return</span>
                <span className="text-xl font-extrabold font-display text-emerald-300 mt-0.5 block">
                  {portfolioData?.metrics ? `${portfolioData.metrics.annualized_return_percent}%` : '...'}
                </span>
                <span className="text-xs text-slate-400">Yearly average growth</span>
              </div>
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-400/25 text-center">
                <span className="text-xs font-semibold text-rose-200 block">Max Drawdown</span>
                <span className="text-xl font-extrabold font-display text-rose-300 mt-0.5 block">
                  {portfolioData?.metrics ? `${portfolioData.metrics.max_drawdown_percent}%` : '...'}
                </span>
                <span className="text-xs text-slate-400">Worst past drop</span>
              </div>
              <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-400/25 text-center">
                <span className="text-xs font-semibold text-sky-200 block">Market Beta</span>
                <span className="text-xl font-extrabold font-display text-sky-300 mt-0.5 block">
                  {portfolioData?.metrics ? (portfolioData.metrics.beta_to_benchmark || 1.0) : '...'}
                </span>
                <span className="text-xs text-slate-400">Sensitivity to market</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Agent Runs Table */}
      <div className="glass-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-fuchsia-400" />
            <h2 className="text-lg font-bold text-white">Recent AI Advisory Plans</h2>
          </div>
          <button
            onClick={() => onNavigate('advisory')}
            className="text-sm text-indigo-300 hover:text-indigo-200 font-semibold flex items-center gap-1"
          >
            Create New Plan <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {recentRuns.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-200">
              <thead className="text-xs uppercase bg-slate-800/80 text-slate-300 border-b border-slate-700">
                <tr>
                  <th className="py-3 px-4 rounded-tl-xl">Run ID</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Agents Used</th>
                  <th className="py-3 px-4">Summary</th>
                  <th className="py-3 px-4 text-right rounded-tr-xl">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {recentRuns.slice(0, 6).map((run) => (
                  <tr key={run.run_id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-sky-300">{run.run_id}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          run.status === 'success'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                        }`}
                      >
                        {run.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-medium">
                      {run.routing?.run_tax_agent && run.routing?.run_portfolio_agent
                        ? 'Tax + Portfolio'
                        : run.routing?.run_tax_agent
                        ? 'Tax Planner'
                        : 'Portfolio'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-200 truncate max-w-md">
                      {run.executive_summary || 'Integrated financial planning report generated.'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => onNavigate('reports')}
                        className="text-sky-300 hover:text-sky-200 font-semibold inline-flex items-center gap-1.5"
                      >
                        <FileCheck className="w-4 h-4" /> View PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 px-4 rounded-2xl bg-slate-800/30 border border-dashed border-slate-700">
            <p className="text-base text-slate-300 mb-3">
              No AI advisory plans created yet for this session.
            </p>
            <button onClick={() => onNavigate('advisory')} className="btn-primary">
              <Sparkles className="w-4 h-4" /> Start Your First AI Plan
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

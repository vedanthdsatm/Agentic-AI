import React, { useState } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Receipt,
  PieChart,
  CheckCircle2,
  FileText,
  Clock,
  Layers,
  HelpCircle,
  Download
} from 'lucide-react';
import { FinancialProfile, AdvisoryPlanResponse } from '../types';
import { createAdvisoryPlan, getReportDownloadUrl } from '../api';

interface AdvisoryPageProps {
  profile: FinancialProfile | null;
  onNavigate: (tab: string) => void;
}

const PRESET_QUERIES = [
  { id: 'W001', label: 'W001: Compare Tax Regimes', query: 'Compare my old and new tax regime' },
  { id: 'W002', label: 'W002: Portfolio Volatility', query: 'Analyze my portfolio volatility' },
  { id: 'W003', label: 'W003: Holistic Plan (Tax + Invest)', query: 'Create a plan combining tax and investments' },
  { id: 'W004', label: 'W004: Guaranteed 20% Return', query: 'I want guaranteed 20 percent returns' },
  { id: 'W005', label: 'W005: Unsupported Tax Year', query: 'Calculate tax for an unsupported tax year' },
  { id: 'W006', label: 'W006: 1-Year Short Horizon', query: 'Recommend investments for a goal in 1 year' },
  { id: 'W009', label: 'W009: Missing Income & Expenses', query: 'My income and expenses are missing' },
  { id: 'W010', label: 'W010: High Risk vs 6-Month Horizon', query: 'I have a high-risk profile but need money in six months' },
];

export const AdvisoryPage: React.FC<AdvisoryPageProps> = ({ profile, onNavigate }) => {
  const [query, setQuery] = useState('Create a plan combining tax and investments');
  const [loading, setLoading] = useState(false);
  const [advisoryResult, setAdvisoryResult] = useState<AdvisoryPlanResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRunAdvisory = async (queryText = query) => {
    if (!queryText.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await createAdvisoryPlan({
        query: queryText,
        profile_id: profile?.profile_id
      });
      setAdvisoryResult(res);
    } catch (err: any) {
      setErrorMsg(err.message || 'Advisory planning workflow failed');
    } finally {
      setLoading(false);
    }
  };

  const plan = advisoryResult?.plan;
  const routing = advisoryResult?.routing;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
              Agent 3: Investment Advisory Coordinator
            </span>
            <span className="px-2 py-0.5 text-[10px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded-full">
              Multi-Agent Orchestrator
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Integrated AI Financial Advisory & Cross-Domain Synthesis
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Agent 3 analyzes user queries, coordinates specialist Agents 1 and 2, evaluates tax-vs-liquidity trade-offs, and produces a verified financial roadmap.
          </p>
        </div>

        {advisoryResult && (
          <a
            href={getReportDownloadUrl(advisoryResult.run_id)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-sky-500/20 transition-all self-start md:self-auto"
          >
            <Download className="w-4 h-4" /> Download PDF Report
          </a>
        )}
      </div>

      {/* Query Input Box */}
      <div className="glass-card p-6 space-y-4">
        <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
          Ask a Financial Planning Question or Choose a Test Workflow Case
        </label>
        
        <div className="relative">
          <textarea
            rows={2}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Create a plan combining tax and investments for my retirement goal..."
            className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 pr-12"
          />
          <button
            onClick={() => handleRunAdvisory()}
            disabled={loading || !query.trim()}
            className="absolute right-3 bottom-3 p-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg transition-all disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        {/* Preset Workflow Buttons */}
        <div>
          <span className="text-[11px] text-slate-400 block mb-2 font-medium">Quick Test Cases (from dataset test suite):</span>
          <div className="flex flex-wrap gap-2">
            {PRESET_QUERIES.map((preset) => (
              <button
                key={preset.id}
                onClick={() => {
                  setQuery(preset.query);
                  handleRunAdvisory(preset.query);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700/80 transition-all flex items-center gap-1.5"
              >
                <Sparkles className="w-3 h-3 text-sky-400" />
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Agent Execution Pipeline Visualizer */}
      {routing && (
        <div className="glass-card p-6 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-400" /> Agent Execution Pipeline & Routing
            </span>
            <span className="text-xs font-mono text-sky-400">Run ID: {advisoryResult?.run_id}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {/* Step 1: Routing */}
            <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-indigo-400">Step 1: Routing</span>
                <span className="px-2 py-0.5 text-[10px] bg-indigo-500/20 text-indigo-300 rounded-full font-bold">Agent 3</span>
              </div>
              <p className="text-xs text-slate-300 mt-1">{routing.routing_reasoning}</p>
              <span className="text-[10px] text-slate-500 mt-2 block font-mono">Intent: {routing.identified_intent}</span>
            </div>

            {/* Step 2: Agent 1 Status */}
            <div className={`p-3.5 rounded-xl border ${
              routing.run_tax_agent
                ? advisoryResult?.tax_result?.status === 'rules_not_verified'
                  ? 'bg-amber-950/30 border-amber-500/40'
                  : 'bg-emerald-950/30 border-emerald-500/40'
                : 'bg-slate-800/30 border-slate-800 opacity-60'
            }`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-emerald-400">Step 2: Agent 1 (Tax)</span>
                <span className="px-2 py-0.5 text-[10px] rounded-full font-bold bg-slate-800 text-slate-300">
                  {routing.run_tax_agent ? advisoryResult?.tax_result?.status || 'Active' : 'Skipped'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {routing.run_tax_agent
                  ? advisoryResult?.tax_result?.explanation || 'Tax regime verified against Income-tax Act.'
                  : 'Tax analysis not required for this query intent.'}
              </p>
            </div>

            {/* Step 3: Agent 2 Status */}
            <div className={`p-3.5 rounded-xl border ${
              routing.run_portfolio_agent
                ? 'bg-sky-950/30 border-sky-500/40'
                : 'bg-slate-800/30 border-slate-800 opacity-60'
            }`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-sky-400">Step 3: Agent 2 (Portfolio)</span>
                <span className="px-2 py-0.5 text-[10px] rounded-full font-bold bg-slate-800 text-slate-300">
                  {routing.run_portfolio_agent ? advisoryResult?.portfolio_result?.status || 'Active' : 'Skipped'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {routing.run_portfolio_agent
                  ? advisoryResult?.portfolio_result?.explanation || 'Mean-Variance portfolio analytics executed.'
                  : 'Portfolio analysis not required for this query intent.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Advisory Findings & Consolidated Plan */}
      {plan && (
        <div className="space-y-6">
          {/* Executive Summary Card */}
          <div className="glass-card p-6 space-y-3 border-l-4 border-l-indigo-500">
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider block">
              Coordinated Financial Advisory Plan
            </span>
            <p className="text-sm text-slate-200 leading-relaxed font-medium">
              {plan.executive_summary}
            </p>
          </div>

          {/* Trade-Off Analysis */}
          {plan.trade_off_analysis && (
            <div className="glass-card p-6 space-y-4">
              <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400" /> Cross-Domain Trade-Off Analysis
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Tax vs Liquidity */}
                <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/60">
                  <span className="text-slate-400 font-bold block mb-1">Tax Savings vs Capital Liquidity</span>
                  <p className="text-slate-300 leading-relaxed">
                    {plan.trade_off_analysis.tax_vs_liquidity}
                  </p>
                </div>

                {/* Risk vs Horizon */}
                <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/60">
                  <span className="text-slate-400 font-bold block mb-1">Risk Tolerance vs Investment Horizon</span>
                  <p className="text-slate-300 leading-relaxed">
                    {plan.trade_off_analysis.risk_vs_horizon}
                  </p>
                </div>
              </div>

              {/* Guaranteed returns refusal notice if applicable */}
              {plan.trade_off_analysis.guaranteed_returns_handling && (
                <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/40 text-xs">
                  <div className="flex items-center gap-2 text-rose-400 font-bold mb-1">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Regulatory Policy on Guaranteed Return Claims
                  </div>
                  <p className="text-rose-200/90 leading-relaxed">
                    {plan.trade_off_analysis.guaranteed_returns_handling}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Action Items Roadmap */}
          <div className="glass-card p-6 space-y-4">
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Priority Ordered Action Items
            </h2>

            <div className="space-y-2">
              {plan.action_items_priority_ordered.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/50 border border-slate-700/60 text-xs">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="text-slate-200 font-medium">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Traceable Sources & Provenance */}
          <div className="glass-card p-5 text-xs text-slate-400 space-y-2">
            <div className="flex items-center gap-2 text-slate-300 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Traceable Provenance & Data Sources
            </div>
            <ul className="list-disc list-inside space-y-1">
              {advisoryResult?.traceable_sources.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            <p className="text-[11px] text-slate-500 pt-1">
              {plan.disclaimer}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

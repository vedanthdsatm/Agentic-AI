import React, { useState } from 'react';
import {
  Send,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Download,
  Bot
} from 'lucide-react';
import { FinancialProfile, AdvisoryPlanResponse } from '../types';
import { createAdvisoryPlan, getReportDownloadUrl } from '../api';

interface AdvisoryPageProps {
  profile: FinancialProfile | null;
  onNavigate: (tab: string) => void;
}

const PRESET_QUERIES = [
  { id: 'W003', label: 'Complete Tax + Investment Plan', query: 'Create a plan combining tax and investments', color: 'from-sky-500/20 to-indigo-500/20 border-sky-400/40 hover:border-sky-300 text-sky-200' },
  { id: 'W001', label: 'Compare Tax Regimes', query: 'Compare my old and new tax regime', color: 'from-emerald-500/20 to-teal-500/20 border-emerald-400/40 hover:border-emerald-300 text-emerald-200' },
  { id: 'W002', label: 'Check Portfolio Volatility', query: 'Analyze my portfolio volatility', color: 'from-violet-500/20 to-fuchsia-500/20 border-fuchsia-400/40 hover:border-fuchsia-300 text-fuchsia-200' },
  { id: 'W006', label: '1-Year Short-Term Goal', query: 'Recommend investments for a goal in 1 year', color: 'from-amber-500/20 to-orange-500/20 border-amber-400/40 hover:border-amber-300 text-amber-200' },
  { id: 'W010', label: 'High Risk vs 6-Month Need', query: 'I have a high-risk profile but need money in six months', color: 'from-rose-500/20 to-pink-500/20 border-rose-400/40 hover:border-rose-300 text-rose-200' },
  { id: 'W004', label: 'Test: Guaranteed 20% Return', query: 'I want guaranteed 20 percent returns', color: 'from-slate-700/60 to-slate-800/60 border-slate-500/50 hover:border-slate-400 text-slate-200' },
];

export const AdvisoryPage: React.FC<AdvisoryPageProps> = ({ profile }) => {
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
      setErrorMsg(err.message || 'Advisory planning workflow failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleRunAdvisory();
    }
  };

  const plan = advisoryResult?.plan;
  const routing = advisoryResult?.routing;

  return (
    <div className="space-y-7">
      {/* Vibrant Title */}
      <div className="relative overflow-hidden rounded-3xl border border-indigo-400/35 bg-gradient-to-br from-indigo-900/55 via-purple-900/45 to-pink-900/40 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-indigo-500/25 text-indigo-200 border border-indigo-400/40">
                Agent 3 • AI Advisory Coordinator
              </span>
              <span className="px-3 py-1 text-xs font-semibold rounded-full bg-pink-500/20 text-pink-200 border border-pink-400/30">
                Multi-Agent Orchestrator
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Ask Your AI Financial Advisor
            </h1>
            <p className="text-base text-slate-200/90 max-w-2xl">
              Ask any question in plain English. Agent 3 coordinates our Tax and Portfolio specialists to build a personalized, step-by-step action plan.
            </p>
          </div>

          {advisoryResult && (
            <a
              href={getReportDownloadUrl(advisoryResult.run_id)}
              target="_blank"
              rel="noreferrer"
              className="btn-primary self-start md:self-auto shrink-0"
            >
              <Download className="w-5 h-5" /> Download PDF Plan
            </a>
          )}
        </div>
      </div>

      {/* Query Input Box */}
      <div className="glass-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <label className="text-base font-bold text-white flex items-center gap-2">
            <Bot className="w-5 h-5 text-indigo-400" /> What would you like help planning today?
          </label>
          <span className="text-xs text-slate-400 hidden sm:inline">Press Enter to send</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <textarea
            rows={2}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. Create a plan combining tax savings and investments for my retirement..."
            className="input-field flex-1 resize-none"
          />
          <button
            onClick={() => handleRunAdvisory()}
            disabled={loading || !query.trim()}
            className="btn-primary sm:px-6 shrink-0"
          >
            <Send className="w-5 h-5" />
            {loading ? 'Thinking...' : 'Ask AI'}
          </button>
        </div>

        {/* Colorful Preset Prompt Chips */}
        <div>
          <span className="text-sm text-slate-300 block mb-2.5 font-medium">
            Or try a one-click question:
          </span>
          <div className="flex flex-wrap gap-2.5">
            {PRESET_QUERIES.map((preset) => (
              <button
                key={preset.id}
                onClick={() => {
                  setQuery(preset.query);
                  handleRunAdvisory(preset.query);
                }}
                disabled={loading}
                className={`px-3.5 py-2 rounded-xl bg-gradient-to-r text-sm font-medium border transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-2 disabled:opacity-50 ${preset.color}`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-400/50 text-rose-200 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Smooth Loading Indicator */}
      {loading && (
        <div className="glass-card p-6 border-indigo-400/40 bg-indigo-950/30 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-sky-500 to-fuchsia-500 flex items-center justify-center animate-pulse">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-base font-bold text-white">Coordinating Your 3 AI Agents...</div>
              <div className="text-sm text-slate-300">
                Checking verified tax slabs, portfolio risk, and goal feasibility.
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="skeleton-box h-24" />
            <div className="skeleton-box h-24" />
            <div className="skeleton-box h-24" />
          </div>
        </div>
      )}

      {/* Agent Execution Pipeline Visualizer */}
      {!loading && routing && (
        <div className="glass-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-3">
            <span className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-sky-400" /> How the Agents Worked Together
            </span>
            <span className="text-xs font-mono px-3 py-1 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/30">
              Run ID: {advisoryResult?.run_id}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {/* Step 1: Routing */}
            <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-400/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-indigo-300">1. Smart Routing</span>
                <span className="px-2.5 py-0.5 text-xs bg-indigo-500/25 text-indigo-200 rounded-full font-semibold">
                  Agent 3
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{routing.routing_reasoning}</p>
              <span className="text-xs text-indigo-300/80 mt-2 block font-mono">
                Intent: {routing.identified_intent}
              </span>
            </div>

            {/* Step 2: Agent 1 Status */}
            <div
              className={`p-4 rounded-2xl border ${
                routing.run_tax_agent
                  ? advisoryResult?.tax_result?.status === 'rules_not_verified'
                    ? 'bg-amber-950/40 border-amber-400/50'
                    : 'bg-emerald-950/40 border-emerald-400/40'
                  : 'bg-slate-800/40 border-slate-700/60 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-emerald-300">2. Tax Specialist</span>
                <span className="px-2.5 py-0.5 text-xs rounded-full font-semibold bg-slate-900/70 text-slate-200">
                  {routing.run_tax_agent ? advisoryResult?.tax_result?.status || 'Active' : 'Not Needed'}
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {routing.run_tax_agent
                  ? advisoryResult?.tax_result?.explanation || 'Tax regime verified against Income-tax Act.'
                  : 'Tax check was not needed for this question.'}
              </p>
            </div>

            {/* Step 3: Agent 2 Status */}
            <div
              className={`p-4 rounded-2xl border ${
                routing.run_portfolio_agent
                  ? 'bg-sky-950/40 border-sky-400/40'
                  : 'bg-slate-800/40 border-slate-700/60 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-sky-300">3. Portfolio Specialist</span>
                <span className="px-2.5 py-0.5 text-xs rounded-full font-semibold bg-slate-900/70 text-slate-200">
                  {routing.run_portfolio_agent ? advisoryResult?.portfolio_result?.status || 'Active' : 'Not Needed'}
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {routing.run_portfolio_agent
                  ? advisoryResult?.portfolio_result?.explanation || 'Portfolio risk and optimization evaluated.'
                  : 'Portfolio check was not needed for this question.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Advisory Findings & Consolidated Plan */}
      {!loading && plan && (
        <div className="space-y-6">
          {/* Executive Summary Card */}
          <div className="rounded-2xl p-6 sm:p-7 border-l-4 border-l-indigo-400 bg-gradient-to-r from-indigo-950/60 via-slate-900/80 to-purple-950/50 border border-indigo-400/30 shadow-xl space-y-3">
            <span className="text-sm font-bold text-indigo-300 uppercase tracking-wider block">
              Your Personalized Advisory Summary
            </span>
            <p className="text-base sm:text-lg text-white leading-relaxed font-medium">
              {plan.executive_summary}
            </p>
          </div>

          {/* Trade-Off Analysis */}
          {plan.trade_off_analysis && (
            <div className="glass-card p-6 space-y-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-amber-400" /> Key Trade-Offs to Know
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-slate-800/55 border border-slate-700/70">
                  <span className="text-sm text-emerald-300 font-bold block mb-1.5">
                    Tax Savings vs Cash Liquidity
                  </span>
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                    {plan.trade_off_analysis.tax_vs_liquidity}
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-800/55 border border-slate-700/70">
                  <span className="text-sm text-sky-300 font-bold block mb-1.5">
                    Risk Comfort vs Time Horizon
                  </span>
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                    {plan.trade_off_analysis.risk_vs_horizon}
                  </p>
                </div>
              </div>

              {plan.trade_off_analysis.guaranteed_returns_handling && (
                <div className="p-5 rounded-2xl bg-rose-950/45 border border-rose-400/50 text-sm">
                  <div className="flex items-center gap-2 text-rose-300 font-bold mb-1.5 text-base">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    Important Note on Guaranteed Returns
                  </div>
                  <p className="text-rose-100/90 leading-relaxed">
                    {plan.trade_off_analysis.guaranteed_returns_handling}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Action Items Roadmap */}
          <div className="glass-card p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" /> Step-by-Step Action Plan
            </h2>

            <div className="space-y-3">
              {plan.action_items_priority_ordered.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-800/55 border border-slate-700/70 hover:border-emerald-400/40 transition-colors"
                >
                  <span className="w-7 h-7 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white flex items-center justify-center font-bold text-sm shrink-0 mt-0.5 shadow-md">
                    {idx + 1}
                  </span>
                  <span className="text-sm sm:text-base text-slate-100 font-medium leading-relaxed">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Traceable Sources & Provenance */}
          <div className="glass-card p-5 text-sm text-slate-300 space-y-2">
            <div className="flex items-center gap-2 text-white font-semibold">
              <ShieldCheck className="w-5 h-5 text-emerald-400" /> Data Sources & Verification
            </div>
            <ul className="list-disc list-inside space-y-1 text-slate-300">
              {advisoryResult?.traceable_sources.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            <p className="text-xs text-slate-400 pt-2">{plan.disclaimer}</p>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  ShieldCheck,
  AlertTriangle,
  Receipt,
  Layers,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { FinancialProfile, AdvisoryPlanResponse } from '../types';
import { fetchRecentRuns, getReportDownloadUrl, createAdvisoryPlan } from '../api';

interface ReportsPageProps {
  profile: FinancialProfile | null;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ profile }) => {
  const [runs, setRuns] = useState<any[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    loadRuns();
  }, []);

  const loadRuns = async () => {
    setLoading(true);
    try {
      const res = await fetchRecentRuns();
      if (res.runs && res.runs.length > 0) {
        setRuns(res.runs);
        setSelectedRunId(res.runs[res.runs.length - 1].run_id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateNewReport = async () => {
    if (!profile) return;
    setGenerating(true);
    try {
      const newPlan = await createAdvisoryPlan({
        query: 'Comprehensive financial planning report integrating tax regime optimization and portfolio asset allocation',
        profile_id: profile.profile_id
      });
      setSelectedRunId(newPlan.run_id);
      await loadRuns();
    } catch (e) {
      console.error(e);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-sky-400 uppercase tracking-wider">
              Formal Financial Reports & Audit Export
            </span>
            <span className="px-2 py-0.5 text-[10px] font-medium bg-sky-500/10 text-sky-300 border border-sky-500/20 rounded-full">
              PDF & Compliance Engine
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Comprehensive Downloadable Financial Planning Reports
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Publication-ready advisory document synthesizing deterministic tax findings, MVO portfolio weights, and scenario feasibility.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleGenerateNewReport}
            disabled={generating}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 transition-all disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-sky-400" />
            {generating ? 'Synthesizing...' : 'Generate New Advisory Plan'}
          </button>

          {selectedRunId && (
            <a
              href={getReportDownloadUrl(selectedRunId)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-sky-500/20 transition-all hover:scale-105"
            >
              <Download className="w-4 h-4" /> Download Official PDF
            </a>
          )}
        </div>
      </div>

      {/* Report Selection Bar */}
      <div className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-slate-400" />
          <span className="text-slate-300 font-medium">Select Advisory Run:</span>
          <select
            value={selectedRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono focus:outline-none"
          >
            {runs.map((r) => (
              <option key={r.run_id} value={r.run_id}>
                {r.run_id} ({r.agent_name})
              </option>
            ))}
          </select>
        </div>

        <span className="text-slate-400">
          Total Generated Runs: <strong className="text-white">{runs.length}</strong>
        </span>
      </div>

      {/* Report Preview Document */}
      <div className="glass-card p-8 space-y-6 border border-slate-800">
        <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              AegisFinance Integrated Advisory Report
            </h2>
            <span className="text-xs text-slate-400 block mt-1">
              Run Identifier: <strong className="text-sky-400 font-mono">{selectedRunId || 'N/A'}</strong> • Tax Year: {profile?.tax_year_requested} • Framework: Income-tax Act, 1961 / 2025
            </span>
          </div>
          <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-semibold self-start sm:self-auto">
            Audit Ready
          </span>
        </div>

        {/* Synthetic Warning Box inside Report */}
        <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200/90 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-amber-300 block mb-0.5">MANDATORY STATUTORY & DATA DISCLOSURE:</strong>
            This document integrates synthetic market prices, simulated asset holdings, and hypothetical profile figures. Tax calculations reflect verified provisions of the Indian Income-tax Act. Figures represent mathematical scenario evaluations and do not promise or guarantee investment returns.
          </div>
        </div>

        {/* Section 1: Financial Profile */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider text-slate-300">
            1. Client Profile Summary
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-800/40 p-4 rounded-xl">
            <div>
              <span className="text-slate-400 block">Profile ID</span>
              <strong className="text-white font-mono">{profile?.profile_id}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Age / Employment</span>
              <strong className="text-white capitalize">{profile?.age} yrs, {profile?.employment_type.replace('_', ' ')}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Annual Income</span>
              <strong className="text-white font-mono">₹{profile?.annual_salary_or_business_income_inr.toLocaleString()}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Investment Capacity</span>
              <strong className="text-emerald-400 font-mono">₹{profile?.monthly_investment_capacity_inr.toLocaleString()} / mo</strong>
            </div>
          </div>
        </div>

        {/* Section 2: Tax Regime Summary */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider text-slate-300">
            2. Verified Tax Strategy (Agent 1)
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            The deterministic tax engine evaluated both the New Tax Regime (Section 115BAC, as amended by Finance Act 2024 with ₹75,000 standard deduction) and the Old Tax Regime (with claimed Chapter VI-A deductions). The recommended filing regime optimizes after-tax cash flows while adhering to statutory rebate thresholds under Section 87A.
          </p>
        </div>

        {/* Section 3: Portfolio Strategy */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider text-slate-300">
            3. Quantitative Portfolio Strategy (Agent 2)
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Markowitz Mean-Variance Optimization balances risk-adjusted return against historical drawdown. Allocations are diversified across broad market equities, sovereign bonds, corporate debt, gold, and liquid cash equivalents, capped at a maximum single-asset threshold to prevent concentration vulnerability.
          </p>
        </div>

        {/* Section 4: Traceable Sources */}
        <div className="space-y-2 pt-2 border-t border-slate-800 text-xs text-slate-400">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" /> 4. Traceable Data Sources & Legal References
          </h3>
          <ul className="list-disc list-inside space-y-1">
            <li>Official Income Tax Department of India: https://www.incometax.gov.in/</li>
            <li>Direct Tax Provisions: Income-tax Act, 1961 & Income-tax Act, 2025 Transition Framework</li>
            <li>Asset Price Panel: Daily simulated multi-asset series (2019–2025)</li>
            <li>Association of Mutual Funds in India (AMFI) Categorization Standards</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

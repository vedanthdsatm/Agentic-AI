import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  ShieldCheck,
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import { FinancialProfile } from '../types';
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
  }, [profile?.profile_id]);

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
    <div className="space-y-7">
      {/* Vibrant Title */}
      <div className="relative overflow-hidden rounded-3xl border border-rose-400/35 bg-gradient-to-br from-rose-900/45 via-indigo-900/45 to-sky-900/40 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/40">
                Official PDF Reports
              </span>
              <span className="px-3 py-1 text-xs font-semibold rounded-full bg-sky-500/20 text-sky-200 border border-sky-400/30">
                Audit-Ready Export
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Download Your Complete Financial Plan
            </h1>
            <p className="text-base text-slate-200/90 max-w-2xl">
              Generate and download a clean PDF combining your verified tax recommendation, optimized portfolio weights, and goal projections.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={handleGenerateNewReport}
              disabled={generating || !profile}
              className="btn-emerald"
            >
              <Sparkles className="w-5 h-5" />
              {generating ? 'Creating Report...' : 'Generate New Report'}
            </button>

            {selectedRunId && (
              <a
                href={getReportDownloadUrl(selectedRunId)}
                target="_blank"
                rel="noreferrer"
                className="btn-primary"
              >
                <Download className="w-5 h-5" /> Download PDF
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Report Selection Bar */}
      <div className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <FileText className="w-5 h-5 text-sky-400 shrink-0" />
          <span className="text-sm font-semibold text-slate-200">Select Saved Report:</span>
          <select
            value={selectedRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
            disabled={loading || runs.length === 0}
            className="input-field sm:w-auto text-sm font-mono py-2"
          >
            {runs.length === 0 ? (
              <option value="">No reports yet — click Generate New Report</option>
            ) : (
              runs.map((r) => (
                <option key={r.run_id} value={r.run_id}>
                  {r.run_id} ({r.agent_name})
                </option>
              ))
            )}
          </select>
        </div>

        <span className="text-sm text-slate-300">
          Saved Reports: <strong className="text-white font-bold">{runs.length}</strong>
        </span>
      </div>

      {/* Report Preview Document */}
      <div className="glass-card p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-700/70 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              AegisFinance Integrated Advisory Report
            </h2>
            <span className="text-sm text-slate-300 block mt-1">
              Run ID: <strong className="text-sky-300 font-mono">{selectedRunId || 'Not generated yet'}</strong> • Tax Year: <strong>{profile?.tax_year_requested || '2026-27'}</strong>
            </span>
          </div>
          <span className="px-3.5 py-1.5 bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 rounded-full text-xs font-bold self-start sm:self-auto">
            Audit Ready
          </span>
        </div>

        {/* Synthetic Notice */}
        <div className="p-4 rounded-2xl bg-amber-950/35 border border-amber-400/40 text-sm text-amber-100/90 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-amber-300 block mb-0.5">Important Disclosure:</strong>
            Market prices and sample holdings are simulated for demonstration. Tax calculations strictly follow official Indian Income-tax Act slabs and never promise guaranteed investment returns.
          </div>
        </div>

        {/* Section 1: Financial Profile */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-sky-300 uppercase tracking-wide">
            1. Client Profile Summary
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-800/50 p-5 rounded-2xl border border-slate-700/60">
            <div>
              <span className="text-xs text-slate-400 block">Profile ID</span>
              <strong className="text-base text-white font-mono">{profile?.profile_id || '—'}</strong>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Age & Work</span>
              <strong className="text-base text-white capitalize">
                {profile ? `${profile.age} yrs, ${profile.employment_type.replace(/_/g, ' ')}` : '—'}
              </strong>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Annual Income</span>
              <strong className="text-base text-white font-mono">
                {profile ? `₹${profile.annual_salary_or_business_income_inr.toLocaleString()}` : '—'}
              </strong>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Monthly SIP Capacity</span>
              <strong className="text-base text-emerald-300 font-mono">
                {profile ? `₹${profile.monthly_investment_capacity_inr.toLocaleString()} / mo` : '—'}
              </strong>
            </div>
          </div>
        </div>

        {/* Section 2: Tax Regime Summary */}
        <div className="space-y-2">
          <h3 className="text-base font-bold text-emerald-300 uppercase tracking-wide">
            2. Verified Tax Strategy (Agent 1)
          </h3>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
            Compares the New Tax Regime (Section 115BAC with ₹75,000 standard deduction) against the Old Tax Regime (including your Section 80C, 80D, HRA, and home loan deductions) to pick the lower-tax filing option while applying official Section 87A rebates.
          </p>
        </div>

        {/* Section 3: Portfolio Strategy */}
        <div className="space-y-2">
          <h3 className="text-base font-bold text-fuchsia-300 uppercase tracking-wide">
            3. Portfolio Strategy (Agent 2)
          </h3>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
            Uses Markowitz Mean-Variance Optimization to balance growth against downside risk across equities, bonds, gold, and liquid funds, capping single-asset concentration so no single holding creates excess risk.
          </p>
        </div>

        {/* Section 4: Traceable Sources */}
        <div className="space-y-2.5 pt-4 border-t border-slate-700/70 text-sm text-slate-300">
          <h3 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" /> 4. Verified Sources & References
          </h3>
          <ul className="list-disc list-inside space-y-1.5 text-slate-300">
            <li>Income Tax Department of India: https://www.incometax.gov.in/</li>
            <li>Income-tax Act, 1961 & Income-tax Act, 2025 Transition Rules</li>
            <li>Simulated Multi-Asset Market Panel (2019–2025)</li>
            <li>AMFI Mutual Fund Categorization Standards</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

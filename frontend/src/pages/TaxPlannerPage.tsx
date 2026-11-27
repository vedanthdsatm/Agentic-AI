import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Calculator,
  Sparkles
} from 'lucide-react';
import { FinancialProfile, TaxAnalysisResponse } from '../types';
import { analyzeTax } from '../api';

interface TaxPlannerPageProps {
  profile: FinancialProfile | null;
}

const formatLakhs = (val: number) => {
  if (!val || val <= 0) return '₹0';
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)} Lakhs`;
  return `₹${val.toLocaleString()}`;
};

export const TaxPlannerPage: React.FC<TaxPlannerPageProps> = ({ profile }) => {
  const [taxYear, setTaxYear] = useState('2026-27');
  const [regimePref, setRegimePref] = useState('compare');
  const [annualSalary, setAnnualSalary] = useState(1200000);
  const [otherIncome, setOtherIncome] = useState(0);
  const [employmentType, setEmploymentType] = useState('salaried');
  const [deduction80c, setDeduction80c] = useState(150000);
  const [otherDeductions, setOtherDeductions] = useState(50000);
  const [hraReceived, setHraReceived] = useState(0);
  const [rentPaid, setRentPaid] = useState(0);
  const [homeLoanInterest, setHomeLoanInterest] = useState(0);

  const [loading, setLoading] = useState(false);
  const [taxResult, setTaxResult] = useState<TaxAnalysisResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setTaxYear(profile.tax_year_requested || '2026-27');
    setRegimePref(profile.regime_preference || 'compare');
    setAnnualSalary(profile.annual_salary_or_business_income_inr || 1200000);
    setOtherIncome(profile.other_income_inr || 0);
    setEmploymentType(profile.employment_type || 'salaried');
    setDeduction80c(profile.deduction_80c_claimed_inr_synthetic || 0);
    setOtherDeductions(profile.other_eligible_deductions_inr_synthetic || 0);
    setHraReceived(profile.hra_received_inr_synthetic || 0);
    setRentPaid(profile.rent_paid_inr_synthetic || 0);
    setHomeLoanInterest(profile.home_loan_interest_inr_synthetic || 0);

    handleRunCalculation(profile.annual_salary_or_business_income_inr);
  }, [profile?.profile_id]);

  const handleRunCalculation = async (salaryToUse = annualSalary) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await analyzeTax({
        profile_id: profile?.profile_id,
        tax_year: taxYear,
        regime_preference: regimePref,
        annual_salary_or_business_income: Number(salaryToUse),
        other_income: Number(otherIncome),
        employment_type: employmentType,
        deduction_80c_claimed: Number(deduction80c),
        other_eligible_deductions: Number(otherDeductions),
        hra_received: Number(hraReceived),
        rent_paid: Number(rentPaid),
        home_loan_interest: Number(homeLoanInterest)
      });
      setTaxResult(res);
    } catch (err: any) {
      setErrorMsg(err.message || 'Tax analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const comp = taxResult?.comparison;
  const isRulesNotVerified = taxResult?.status === 'rules_not_verified';
  const newTax = comp?.new_regime?.total_tax_payable || 0;
  const oldTax = comp?.old_regime?.total_tax_payable || 0;
  const maxTax = Math.max(newTax, oldTax, 1);

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-emerald-900/45 via-teal-900/40 to-sky-900/40 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
                Agent 1 • Tax Planner
              </span>
              <span className="px-3 py-1 text-xs font-semibold rounded-full bg-teal-500/20 text-teal-200 border border-teal-400/30">
                Verified Official Slabs
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Income-Tax Regime Comparison & Savings
            </h1>
            <p className="text-base text-slate-200/90 max-w-2xl">
              Enter your income and deductions to compare the <strong>New</strong> and <strong>Old</strong> tax regimes side by side and see which saves you more.
            </p>
          </div>

          <div className="flex items-center gap-2.5 text-sm text-emerald-200 bg-slate-900/70 px-4 py-3 rounded-2xl border border-emerald-400/30 shrink-0">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="font-medium">100% Deterministic Rules</span>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-400/50 text-rose-200 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Grid: Inputs vs Outputs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Tax Parameters Input */}
        <div className="lg:col-span-5 glass-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Calculator className="w-5 h-5 text-emerald-400" /> Your Income & Deductions
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-semibold text-slate-200 block mb-1.5">Financial Year</label>
              <select
                value={taxYear}
                onChange={(e) => setTaxYear(e.target.value)}
                className="input-field text-sm"
              >
                <option value="2026-27">FY 2026-27 (2025 Act)</option>
                <option value="2025-26">FY 2025-26 (AY 2026-27)</option>
                <option value="UNSUPPORTED_YEAR">1999-00 (Test Refusal)</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-200 block mb-1.5">Employment Type</label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="input-field text-sm"
              >
                <option value="salaried">Salaried</option>
                <option value="self_employed">Self Employed</option>
                <option value="business_owner">Business Owner</option>
                <option value="retired">Retired / Pensioner</option>
              </select>
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-slate-700/60">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-slate-200">Gross Annual Income (₹)</label>
                <span className="text-xs font-semibold text-emerald-300">{formatLakhs(annualSalary)}</span>
              </div>
              <input
                type="number"
                value={annualSalary}
                onChange={(e) => setAnnualSalary(Number(e.target.value))}
                className="input-field font-mono"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-slate-200">Other Income / Interest (₹)</label>
                <span className="text-xs font-medium text-slate-400">{formatLakhs(otherIncome)}</span>
              </div>
              <input
                type="number"
                value={otherIncome}
                onChange={(e) => setOtherIncome(Number(e.target.value))}
                className="input-field font-mono"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-slate-200">Section 80C Investments (₹)</label>
                <span className="text-xs text-slate-400">Max ₹1.5L (Old)</span>
              </div>
              <input
                type="number"
                value={deduction80c}
                onChange={(e) => setDeduction80c(Number(e.target.value))}
                className="input-field font-mono"
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-200 block mb-1.5">
                Section 80D Health & Other Deductions (₹)
              </label>
              <input
                type="number"
                value={otherDeductions}
                onChange={(e) => setOtherDeductions(Number(e.target.value))}
                className="input-field font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-slate-200 block mb-1.5">HRA Received (₹)</label>
                <input
                  type="number"
                  value={hraReceived}
                  onChange={(e) => setHraReceived(Number(e.target.value))}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-200 block mb-1.5">Annual Rent Paid (₹)</label>
                <input
                  type="number"
                  value={rentPaid}
                  onChange={(e) => setRentPaid(Number(e.target.value))}
                  className="input-field font-mono"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-slate-200">Home Loan Interest u/s 24(b) (₹)</label>
                <span className="text-xs text-slate-400">Max ₹2L (Old)</span>
              </div>
              <input
                type="number"
                value={homeLoanInterest}
                onChange={(e) => setHomeLoanInterest(Number(e.target.value))}
                className="input-field font-mono"
              />
            </div>
          </div>

          <button
            onClick={() => handleRunCalculation()}
            disabled={loading}
            className="btn-emerald w-full mt-2"
          >
            <Sparkles className="w-5 h-5" />
            {loading ? 'Calculating Verified Slabs...' : 'Calculate & Compare Tax'}
          </button>
        </div>

        {/* Right Column: Comparison & Slab Details */}
        <div className="lg:col-span-7 space-y-6">
          {isRulesNotVerified && (
            <div className="glass-card p-6 border-amber-400/60 bg-amber-950/40">
              <div className="flex items-start gap-3.5">
                <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-amber-300">
                    Tax Year Not Verified
                  </h3>
                  <p className="text-sm text-amber-100/90 leading-relaxed">
                    Tax rules for financial year <strong>{taxYear}</strong> are not in our verified repository. AegisFinance strictly refuses to guess or invent tax slabs.
                  </p>
                  <p className="text-sm text-slate-300">
                    Please pick <strong>FY 2026-27</strong> or <strong>FY 2025-26</strong> to see verified calculations.
                  </p>
                </div>
              </div>
            </div>
          )}

          {loading && !comp && (
            <div className="space-y-4">
              <div className="skeleton-box h-28" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="skeleton-box h-64" />
                <div className="skeleton-box h-64" />
              </div>
            </div>
          )}

          {comp && !isRulesNotVerified && (
            <>
              {/* Recommendation Callout */}
              <div
                className={`rounded-2xl p-6 border-2 shadow-xl ${
                  comp.recommended_regime === 'new'
                    ? 'border-sky-400/60 bg-gradient-to-r from-sky-900/50 via-cyan-900/40 to-indigo-900/40'
                    : 'border-emerald-400/60 bg-gradient-to-r from-emerald-900/50 via-teal-900/40 to-cyan-900/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <CheckCircle2
                      className={`w-7 h-7 ${
                        comp.recommended_regime === 'new' ? 'text-sky-300' : 'text-emerald-300'
                      }`}
                    />
                    <span className="text-lg sm:text-xl font-extrabold font-display text-white">
                      Best Option: {comp.recommended_regime?.toUpperCase()} TAX REGIME
                    </span>
                  </div>
                  <span className="px-4 py-1.5 rounded-full text-sm font-bold bg-white/15 text-white border border-white/25">
                    You Save ₹{comp.tax_savings_with_recommended.toLocaleString()}
                  </span>
                </div>
                <p className="text-sm sm:text-base text-slate-200 mt-3 leading-relaxed">
                  {comp.key_differences[0] ||
                    'Recommended based on your income and claimed deductions.'}
                </p>

                {/* Visual Side-by-Side Bar Comparison */}
                <div className="mt-5 space-y-3 pt-4 border-t border-white/10">
                  <div>
                    <div className="flex justify-between text-sm font-medium mb-1">
                      <span className="text-sky-200">New Regime Tax</span>
                      <span className="font-mono text-white font-bold">₹{newTax.toLocaleString()}</span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-900/70 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-400 transition-all duration-500"
                        style={{ width: `${Math.max(4, Math.round((newTax / maxTax) * 100))}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm font-medium mb-1">
                      <span className="text-emerald-200">Old Regime Tax</span>
                      <span className="font-mono text-white font-bold">₹{oldTax.toLocaleString()}</span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-900/70 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-500"
                        style={{ width: `${Math.max(4, Math.round((oldTax / maxTax) * 100))}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Side-by-Side Regime Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* New Regime Card */}
                <div
                  className={`glass-card p-6 space-y-4 ${
                    comp.recommended_regime === 'new' ? 'ring-2 ring-sky-400/60' : ''
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
                    <div>
                      <span className="text-base font-bold text-sky-300">New Regime (115BAC)</span>
                      <span className="text-xs text-slate-400 block mt-0.5">
                        {comp.new_regime?.legal_framework}
                      </span>
                    </div>
                    {comp.recommended_regime === 'new' && (
                      <span className="px-2.5 py-1 text-xs bg-sky-500/20 text-sky-200 border border-sky-400/40 font-bold rounded-full">
                        Lowest Tax
                      </span>
                    )}
                  </div>

                  <div className="space-y-2.5 text-sm text-slate-200">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Gross Income</span>
                      <span className="font-mono">₹{comp.new_regime?.gross_total_income.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Standard Deduction</span>
                      <span className="font-mono text-emerald-300">
                        - ₹{comp.new_regime?.standard_deduction.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold border-t border-slate-700/60 pt-2">
                      <span>Taxable Income</span>
                      <span className="font-mono text-white">
                        ₹{comp.new_regime?.net_taxable_income.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Slab Tax</span>
                      <span className="font-mono">₹{comp.new_regime?.slab_tax.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Rebate u/s 87A</span>
                      <span className="font-mono text-emerald-300">
                        - ₹{comp.new_regime?.rebate_87a.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Health & Ed. Cess (4%)</span>
                      <span className="font-mono">
                        ₹{comp.new_regime?.health_and_education_cess.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-lg font-extrabold text-sky-300 border-t border-slate-700 pt-3">
                      <span>Total Tax</span>
                      <span className="font-mono">
                        ₹{comp.new_regime?.total_tax_payable.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 text-right">
                      Effective Rate: <strong className="text-slate-200">{comp.new_regime?.effective_tax_rate_percent}%</strong>
                    </div>
                  </div>
                </div>

                {/* Old Regime Card */}
                <div
                  className={`glass-card p-6 space-y-4 ${
                    comp.recommended_regime === 'old' ? 'ring-2 ring-emerald-400/60' : ''
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
                    <div>
                      <span className="text-base font-bold text-emerald-300">Old Tax Regime</span>
                      <span className="text-xs text-slate-400 block mt-0.5">
                        {comp.old_regime?.legal_framework}
                      </span>
                    </div>
                    {comp.recommended_regime === 'old' && (
                      <span className="px-2.5 py-1 text-xs bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 font-bold rounded-full">
                        Lowest Tax
                      </span>
                    )}
                  </div>

                  <div className="space-y-2.5 text-sm text-slate-200">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Gross Income</span>
                      <span className="font-mono">₹{comp.old_regime?.gross_total_income.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Standard Deduction</span>
                      <span className="font-mono text-emerald-300">
                        - ₹{comp.old_regime?.standard_deduction.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">80C & 80D Deductions</span>
                      <span className="font-mono text-emerald-300">
                        - ₹{comp.old_regime?.eligible_chapter_via_deductions.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">HRA & Home Loan</span>
                      <span className="font-mono text-emerald-300">
                        - ₹
                        {(
                          (comp.old_regime?.eligible_hra_exemption || 0) +
                          (comp.old_regime?.home_loan_interest_deduction || 0)
                        ).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold border-t border-slate-700/60 pt-2">
                      <span>Taxable Income</span>
                      <span className="font-mono text-white">
                        ₹{comp.old_regime?.net_taxable_income.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Slab Tax</span>
                      <span className="font-mono">₹{comp.old_regime?.slab_tax.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-lg font-extrabold text-emerald-300 border-t border-slate-700 pt-3">
                      <span>Total Tax</span>
                      <span className="font-mono">
                        ₹{comp.old_regime?.total_tax_payable.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 text-right">
                      Effective Rate: <strong className="text-slate-200">{comp.old_regime?.effective_tax_rate_percent}%</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Slabs Breakdown Table */}
              <div className="glass-card p-6">
                <h3 className="text-base font-bold text-white mb-4">
                  Slab-by-Slab Breakdown ({comp.recommended_regime?.toUpperCase()} Regime)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left text-slate-200">
                    <thead className="text-xs uppercase bg-slate-800/90 text-slate-300">
                      <tr>
                        <th className="py-3 px-4 rounded-tl-xl">Income Slab</th>
                        <th className="py-3 px-4">Tax Rate</th>
                        <th className="py-3 px-4">Taxable Amount</th>
                        <th className="py-3 px-4 text-right rounded-tr-xl">Tax</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 font-mono">
                      {(comp.recommended_regime === 'new'
                        ? comp.new_regime?.slab_breakdowns
                        : comp.old_regime?.slab_breakdowns
                      )?.map((s, i) => (
                        <tr key={i} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3 px-4 text-white font-sans font-medium">{s.slab_range}</td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-500/15 text-sky-300">
                              {s.rate_percent}%
                            </span>
                          </td>
                          <td className="py-3 px-4">₹{s.taxable_amount_in_slab.toLocaleString()}</td>
                          <td className="py-3 px-4 text-right text-emerald-300 font-bold">
                            ₹{s.tax_in_slab.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Sources & Provenance */}
              <div className="glass-card p-5 text-sm text-slate-300 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>Verified against official Income Tax Department of India slabs.</span>
                </div>
                <a
                  href={comp.new_regime?.official_source_url || 'https://www.incometax.gov.in/'}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-300 hover:text-sky-200 inline-flex items-center gap-1.5 font-semibold"
                >
                  Official Portal <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

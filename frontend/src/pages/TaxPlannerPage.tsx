import React, { useState, useEffect } from 'react';
import {
  Receipt,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Info,
  CheckCircle2,
  ExternalLink,
  Calculator
} from 'lucide-react';
import { FinancialProfile, TaxAnalysisResponse } from '../types';
import { analyzeTax } from '../api';

interface TaxPlannerPageProps {
  profile: FinancialProfile | null;
}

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
      setErrorMsg(err.message || 'Tax analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const comp = taxResult?.comparison;
  const isRulesNotVerified = taxResult?.status === 'rules_not_verified';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              Agent 1: Tax Planning Specialist
            </span>
            <span className="px-2 py-0.5 text-[10px] font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded-full">
              Deterministic Tax Engine
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Indian Income-Tax Regime Comparison & Deductions
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Verified direct-tax calculations adhering strictly to the Income-tax Act, 1961 and the Income-tax Act, 2025 transition.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-800/80 px-3 py-2 rounded-xl border border-slate-700">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Never invents or fabricates tax amounts</span>
        </div>
      </div>

      {/* Main Grid: Inputs vs Outputs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Tax Parameters Input */}
        <div className="lg:col-span-5 glass-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
            <Calculator className="w-4 h-4 text-sky-400" /> Tax Parameters & Eligible Deductions
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-slate-300 block mb-1">Financial Year</label>
              <select
                value={taxYear}
                onChange={(e) => setTaxYear(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              >
                <option value="2026-27">FY 2026-27 (2025 Act Transition)</option>
                <option value="2025-26">FY 2025-26 (AY 2026-27)</option>
                <option value="UNSUPPORTED_YEAR">1999-00 (Test Unverified Rule Refusal)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-300 block mb-1">Employment Type</label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              >
                <option value="salaried">Salaried (₹75k New / ₹50k Old Std Ded)</option>
                <option value="self_employed">Self Employed</option>
                <option value="business_owner">Business Owner</option>
                <option value="retired">Pensioner / Retired</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div>
              <label className="text-[11px] font-medium text-slate-300 block mb-1">Gross Annual Income (₹)</label>
              <input
                type="number"
                value={annualSalary}
                onChange={(e) => setAnnualSalary(Number(e.target.value))}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-300 block mb-1">Other Income / Interest (₹)</label>
              <input
                type="number"
                value={otherIncome}
                onChange={(e) => setOtherIncome(Number(e.target.value))}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-300 block mb-1">
                Section 80C Claimed (₹) <span className="text-slate-500 text-[10px]">(Max ₹1.5L in Old Regime)</span>
              </label>
              <input
                type="number"
                value={deduction80c}
                onChange={(e) => setDeduction80c(Number(e.target.value))}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-300 block mb-1">
                Section 80D Health Insurance & Other Deductions (₹)
              </label>
              <input
                type="number"
                value={otherDeductions}
                onChange={(e) => setOtherDeductions(Number(e.target.value))}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-slate-300 block mb-1">HRA Received (₹)</label>
                <input
                  type="number"
                  value={hraReceived}
                  onChange={(e) => setHraReceived(Number(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-300 block mb-1">Annual Rent Paid (₹)</label>
                <input
                  type="number"
                  value={rentPaid}
                  onChange={(e) => setRentPaid(Number(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-300 block mb-1">
                Home Loan Interest u/s 24(b) (₹) <span className="text-slate-500 text-[10px]">(Max ₹2L in Old Regime)</span>
              </label>
              <input
                type="number"
                value={homeLoanInterest}
                onChange={(e) => setHomeLoanInterest(Number(e.target.value))}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <button
            onClick={() => handleRunCalculation()}
            disabled={loading}
            className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-semibold text-xs shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
          >
            {loading ? 'Evaluating Verified Slabs...' : 'Recalculate Tax Regimes'}
          </button>
        </div>

        {/* Right Column: Comparison & Slab Details */}
        <div className="lg:col-span-7 space-y-6">
          {/* Unverified Rules Notice Banner if triggered */}
          {isRulesNotVerified && (
            <div className="glass-card p-6 border-amber-500/50 bg-amber-950/30">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-amber-300">
                    STATUS: RULES_NOT_VERIFIED
                  </h3>
                  <p className="text-xs text-amber-200/90 mt-1">
                    Tax rules for financial year '{taxYear}' are not verified in the official rules repository.
                    Per system specification, the AI agent strictly refuses to fabricate or guess tax rates.
                  </p>
                  <p className="text-xs text-slate-400 mt-2">
                    Please select a verified financial year (such as FY 2026-27 or FY 2025-26) to view verified calculations.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Comparison Cards */}
          {comp && !isRulesNotVerified && (
            <>
              {/* Recommendation Callout */}
              <div className={`glass-card p-5 border-l-4 ${
                comp.recommended_regime === 'new' ? 'border-l-sky-500 bg-sky-950/20' : 'border-l-emerald-500 bg-emerald-950/20'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`w-5 h-5 ${comp.recommended_regime === 'new' ? 'text-sky-400' : 'text-emerald-400'}`} />
                    <span className="text-sm font-bold text-white uppercase tracking-wider">
                      Recommended: {comp.recommended_regime?.toUpperCase()} TAX REGIME
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-white border border-white/20">
                    Saves ₹{comp.tax_savings_with_recommended.toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-2">
                  {comp.key_differences[0] || 'Optimized tax structure based on your income profile and claimed deductions.'}
                </p>
              </div>

              {/* Side-by-Side Regime Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* New Regime Card */}
                <div className={`glass-card p-5 space-y-3 ${comp.recommended_regime === 'new' ? 'ring-1 ring-sky-500/50' : ''}`}>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div>
                      <span className="text-xs font-bold text-sky-400 uppercase">New Regime (115BAC)</span>
                      <span className="text-[10px] text-slate-400 block">{comp.new_regime?.legal_framework}</span>
                    </div>
                    {comp.recommended_regime === 'new' && (
                      <span className="px-2 py-0.5 text-[10px] bg-sky-500/20 text-sky-300 font-bold rounded-full">Lowest Tax</span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Gross Income:</span>
                      <span className="font-mono">₹{comp.new_regime?.gross_total_income.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Standard Deduction:</span>
                      <span className="font-mono text-emerald-400">- ₹{comp.new_regime?.standard_deduction.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between font-semibold border-t border-slate-800 pt-1">
                      <span>Net Taxable Income:</span>
                      <span className="font-mono text-white">₹{comp.new_regime?.net_taxable_income.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Slab Tax:</span>
                      <span className="font-mono">₹{comp.new_regime?.slab_tax.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Rebate u/s 87A:</span>
                      <span className="font-mono text-emerald-400">- ₹{comp.new_regime?.rebate_87a.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Cess (4%):</span>
                      <span className="font-mono">₹{comp.new_regime?.health_and_education_cess.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-sky-400 border-t border-slate-700 pt-2">
                      <span>Total Tax Payable:</span>
                      <span className="font-mono">₹{comp.new_regime?.total_tax_payable.toLocaleString()}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 text-right">
                      Effective Tax Rate: {comp.new_regime?.effective_tax_rate_percent}%
                    </div>
                  </div>
                </div>

                {/* Old Regime Card */}
                <div className={`glass-card p-5 space-y-3 ${comp.recommended_regime === 'old' ? 'ring-1 ring-emerald-500/50' : ''}`}>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div>
                      <span className="text-xs font-bold text-emerald-400 uppercase">Old Tax Regime</span>
                      <span className="text-[10px] text-slate-400 block">{comp.old_regime?.legal_framework}</span>
                    </div>
                    {comp.recommended_regime === 'old' && (
                      <span className="px-2 py-0.5 text-[10px] bg-emerald-500/20 text-emerald-300 font-bold rounded-full">Lowest Tax</span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Gross Income:</span>
                      <span className="font-mono">₹{comp.old_regime?.gross_total_income.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Standard Deduction:</span>
                      <span className="font-mono text-emerald-400">- ₹{comp.old_regime?.standard_deduction.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Eligible 80C & Other:</span>
                      <span className="font-mono text-emerald-400">- ₹{comp.old_regime?.eligible_chapter_via_deductions.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">HRA & Home Loan:</span>
                      <span className="font-mono text-emerald-400">
                        - ₹{((comp.old_regime?.eligible_hra_exemption || 0) + (comp.old_regime?.home_loan_interest_deduction || 0)).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold border-t border-slate-800 pt-1">
                      <span>Net Taxable Income:</span>
                      <span className="font-mono text-white">₹{comp.old_regime?.net_taxable_income.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Slab Tax:</span>
                      <span className="font-mono">₹{comp.old_regime?.slab_tax.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-emerald-400 border-t border-slate-700 pt-2">
                      <span>Total Tax Payable:</span>
                      <span className="font-mono">₹{comp.old_regime?.total_tax_payable.toLocaleString()}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 text-right">
                      Effective Tax Rate: {comp.old_regime?.effective_tax_rate_percent}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Slabs Breakdown Table */}
              <div className="glass-card p-5">
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">
                  Verified Slabs Detail: {comp.recommended_regime?.toUpperCase()} Regime
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left text-slate-300">
                    <thead className="text-[10px] uppercase bg-slate-800 text-slate-400">
                      <tr>
                        <th className="py-2 px-3">Slab Range</th>
                        <th className="py-2 px-3">Rate</th>
                        <th className="py-2 px-3">Taxable in Slab</th>
                        <th className="py-2 px-3 text-right">Tax in Slab</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 font-mono">
                      {(comp.recommended_regime === 'new' ? comp.new_regime?.slab_breakdowns : comp.old_regime?.slab_breakdowns)?.map((s, i) => (
                        <tr key={i} className="hover:bg-slate-800/20">
                          <td className="py-2 px-3 text-slate-200">{s.slab_range}</td>
                          <td className="py-2 px-3">{s.rate_percent}%</td>
                          <td className="py-2 px-3">₹{s.taxable_amount_in_slab.toLocaleString()}</td>
                          <td className="py-2 px-3 text-right text-emerald-400 font-semibold">₹{s.tax_in_slab.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Sources & Provenance */}
              <div className="glass-card p-4 text-xs text-slate-400 space-y-1">
                <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Official Provenance & Verification
                </div>
                <p>
                  Rules verified from the official Income Tax Department of India (Finance Act, 2024 & Income-tax Act, 2025 transition).
                </p>
                <a
                  href={comp.new_regime?.official_source_url || 'https://www.incometax.gov.in/'}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 mt-1 font-medium"
                >
                  Verify on Income Tax India Portal <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

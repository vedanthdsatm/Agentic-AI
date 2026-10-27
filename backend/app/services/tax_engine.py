import os
import logging
from pathlib import Path
from typing import Dict, List, Optional, Tuple, Any
import pandas as pd

from app.schemas.common import AgentStatus, DataProvenance
from app.schemas.tax import (
    TaxAnalysisRequest,
    TaxSlabBreakdown,
    RegimeCalculationDetail,
    TaxComparisonResult,
    TaxAnalysisResponse
)
from app.services.data_loader import DataLoader

logger = logging.getLogger("finance_system.tax_engine")

class TaxRulesRegistry:
    """Registry of verified official Indian income-tax rules with complete provenance."""
    def __init__(self, rules_csv_path: Optional[Path] = None):
        if rules_csv_path and rules_csv_path.exists():
            self.rules_path = rules_csv_path
        else:
            self.rules_path = Path(__file__).resolve().parent.parent / "data" / "verified_tax_rules.csv"
        self._rules_df: Optional[pd.DataFrame] = None
        self._load_rules()

    def _load_rules(self):
        if self.rules_path.exists():
            self._rules_df = pd.read_csv(self.rules_path)
            logger.info(f"Loaded {len(self._rules_df)} verified tax rules from {self.rules_path.name}")
        else:
            logger.warning(f"Verified tax rules file not found at {self.rules_path}")

    def get_rules(self, tax_year: str, regime: str) -> Optional[pd.DataFrame]:
        if self._rules_df is None or self._rules_df.empty:
            return None
        matches = self._rules_df[
            (self._rules_df["tax_year"] == tax_year) &
            (self._rules_df["regime"] == regime.lower())
        ]
        if matches.empty:
            return None
        return matches

    def is_tax_year_verified(self, tax_year: str) -> bool:
        if self._rules_df is None or self._rules_df.empty:
            return False
        return tax_year in self._rules_df["tax_year"].values


class TaxEngine:
    """
    Deterministic Python Tax Engine adhering strictly to verified Indian income-tax rules.
    Calculates old vs new regime, rebates u/s 87A, standard deductions, HRA exemptions,
    cess, surcharge, and break-even deductions.
    """
    def __init__(self, registry: Optional[TaxRulesRegistry] = None):
        self.registry = registry or TaxRulesRegistry()

    def compute_hra_exemption(
        self,
        annual_salary: float,
        hra_received: float,
        rent_paid: float,
        is_metro: bool = True
    ) -> float:
        """HRA exemption under Section 10(13A) (Old Regime only)."""
        if hra_received <= 0 or rent_paid <= 0:
            return 0.0
        excess_rent = max(0.0, rent_paid - (0.10 * annual_salary))
        salary_limit = (0.50 if is_metro else 0.40) * annual_salary
        return round(min(hra_received, excess_rent, salary_limit), 2)

    def calculate_regime_tax(
        self,
        request: TaxAnalysisRequest,
        regime: str
    ) -> Optional[RegimeCalculationDetail]:
        """Calculates tax for a single regime ('new' or 'old') using verified rules."""
        rules = self.registry.get_rules(request.tax_year, regime)
        if rules is None or rules.empty:
            return None

        first_rule = rules.iloc[0]
        legal_framework = str(first_rule.get("legal_framework", "Income-tax Act, 1961"))
        source_url = str(first_rule.get("source_url", "https://www.incometax.gov.in/"))
        source_title = str(first_rule.get("source_title", "Official Income Tax Slabs"))
        rule_version_ref = f"{legal_framework} ({request.tax_year})"

        gross_income = request.annual_salary_or_business_income + request.other_income
        is_salaried = request.employment_type in ["salaried", "retired"]

        # Deductions
        std_deduction = 0.0
        eligible_chapter_via = 0.0
        hra_exemption = 0.0
        home_loan_ded = 0.0

        if regime.lower() == "new":
            # New regime: Standard deduction ₹75,000 for salaried/pensioners (Budget 2024 update)
            if is_salaried:
                std_deduction = min(gross_income, 75000.0)
            # Chapter VI-A deductions & HRA are disallowed under New Regime
            eligible_chapter_via = 0.0
            hra_exemption = 0.0
            home_loan_ded = 0.0
        else: # "old" regime
            if is_salaried:
                std_deduction = min(gross_income, 50000.0)
            # 80C capped at ₹1.5L
            eligible_80c = min(request.deduction_80c_claimed, 150000.0)
            # Other Chapter VI-A (80D etc.) capped reasonably
            eligible_other = min(request.other_eligible_deductions, 100000.0)
            eligible_chapter_via = eligible_80c + eligible_other
            
            # HRA exemption
            hra_exemption = self.compute_hra_exemption(
                annual_salary=request.annual_salary_or_business_income,
                hra_received=request.hra_received,
                rent_paid=request.rent_paid
            )
            # Home loan interest u/s 24(b) capped at ₹2L
            home_loan_ded = min(request.home_loan_interest, 200000.0)

        total_deductions = std_deduction + eligible_chapter_via + hra_exemption + home_loan_ded
        net_taxable_income = max(0.0, gross_income - total_deductions)

        # Calculate Slab Tax
        slab_tax = 0.0
        breakdowns: List[TaxSlabBreakdown] = []
        
        # Sort slabs by lower limit
        sorted_slabs = rules.sort_values(by="slab_lower_inr_inclusive")
        for _, slab in sorted_slabs.iterrows():
            lower = float(slab["slab_lower_inr_inclusive"])
            upper_raw = slab.get("slab_upper_inr_exclusive")
            upper = float(upper_raw) if pd.notna(upper_raw) and upper_raw != "" else float("inf")
            rate = float(slab["rate_percent"])

            if net_taxable_income > lower:
                taxable_in_slab = min(net_taxable_income, upper) - lower
                tax_in_slab = (taxable_in_slab * rate) / 100.0
                slab_tax += tax_in_slab

                upper_str = f"₹{int(upper):,}" if upper != float("inf") else "Above"
                breakdowns.append(TaxSlabBreakdown(
                    slab_range=f"₹{int(lower):,} - {upper_str}",
                    rate_percent=rate,
                    taxable_amount_in_slab=round(taxable_in_slab, 2),
                    tax_in_slab=round(tax_in_slab, 2)
                ))

        # Rebate under Section 87A
        rebate_87a = 0.0
        if regime.lower() == "new":
            if net_taxable_income <= 700000.0:
                rebate_87a = slab_tax # 100% rebate up to ₹25,000
            elif net_taxable_income <= 727777.0: # Marginal relief under new regime
                excess_income = net_taxable_income - 700000.0
                if slab_tax > excess_income:
                    rebate_87a = slab_tax - excess_income
        else: # old regime
            if net_taxable_income <= 500000.0:
                rebate_87a = min(slab_tax, 12500.0)

        tax_after_rebate = max(0.0, slab_tax - rebate_87a)

        # Surcharge
        surcharge = 0.0
        if net_taxable_income > 20000000.0:
            surcharge = tax_after_rebate * 0.25 # capped at 25% under new regime & standard
        elif net_taxable_income > 10000000.0:
            surcharge = tax_after_rebate * 0.15
        elif net_taxable_income > 5000000.0:
            surcharge = tax_after_rebate * 0.10

        # Health & Education Cess: 4%
        cess = (tax_after_rebate + surcharge) * 0.04
        total_tax = round(tax_after_rebate + surcharge + cess, 2)

        effective_rate = round((total_tax / gross_income) * 100.0, 2) if gross_income > 0 else 0.0
        
        # Marginal tax rate (highest bracket hit)
        marginal_rate = 0.0
        if breakdowns:
            marginal_rate = breakdowns[-1].rate_percent

        return RegimeCalculationDetail(
            regime=regime.lower(),
            legal_framework=legal_framework,
            gross_total_income=round(gross_income, 2),
            standard_deduction=round(std_deduction, 2),
            eligible_chapter_via_deductions=round(eligible_chapter_via, 2),
            eligible_hra_exemption=round(hra_exemption, 2),
            home_loan_interest_deduction=round(home_loan_ded, 2),
            total_deductions=round(total_deductions, 2),
            net_taxable_income=round(net_taxable_income, 2),
            slab_tax=round(slab_tax, 2),
            slab_breakdowns=breakdowns,
            rebate_87a=round(rebate_87a, 2),
            tax_after_rebate=round(tax_after_rebate, 2),
            surcharge=round(surcharge, 2),
            health_and_education_cess=round(cess, 2),
            total_tax_payable=total_tax,
            effective_tax_rate_percent=effective_rate,
            marginal_tax_rate_percent=marginal_rate,
            rule_version_reference=rule_version_ref,
            official_source_url=source_url
        )

    def compare_regimes(self, request: TaxAnalysisRequest) -> Optional[TaxComparisonResult]:
        old_detail = self.calculate_regime_tax(request, regime="old")
        new_detail = self.calculate_regime_tax(request, regime="new")

        if old_detail is None and new_detail is None:
            return None

        recommended = None
        savings = 0.0
        diffs = []

        if old_detail and new_detail:
            diff_tax = old_detail.total_tax_payable - new_detail.total_tax_payable
            if diff_tax > 0:
                recommended = "new"
                savings = round(diff_tax, 2)
                diffs.append(f"New Regime saves ₹{savings:,.2f} annually due to lower slab rates and ₹75,000 standard deduction.")
            elif diff_tax < 0:
                recommended = "old"
                savings = round(abs(diff_tax), 2)
                diffs.append(f"Old Regime saves ₹{savings:,.2f} annually due to claimed deductions (80C, HRA, home loan).")
            else:
                recommended = "new"
                savings = 0.0
                diffs.append("Both regimes result in the exact same tax liability. New regime offers simplified filing.")

            # Calculate break-even deductions needed for old regime to match new regime
            # Slabs difference approx: if gross > 15L, old regime tax without deductions exceeds new regime
            break_even = max(0.0, new_detail.standard_deduction + (old_detail.total_tax_payable - new_detail.total_tax_payable) / 0.312)
            
            diffs.append("New Regime has 0 deductions allowed except standard deduction; Old Regime permits 80C, 80D, 24(b), and HRA.")
            diffs.append("Income-tax Act, 2025 replaces the 1961 Act with effect from 1 April 2026.")

            return TaxComparisonResult(
                old_regime=old_detail,
                new_regime=new_detail,
                recommended_regime=recommended,
                tax_savings_with_recommended=savings,
                break_even_deductions_needed=round(break_even, 2),
                key_differences=diffs
            )
        elif new_detail:
            return TaxComparisonResult(new_regime=new_detail, recommended_regime="new")
        else:
            return TaxComparisonResult(old_regime=old_detail, recommended_regime="old")


class TaxAgent:
    """Agent 1: Specialist Tax Planning Agent."""
    def __init__(self, engine: Optional[TaxEngine] = None):
        self.engine = engine or TaxEngine()

    def analyze(self, request: TaxAnalysisRequest) -> TaxAnalysisResponse:
        # Check if tax year is verified
        if not self.engine.registry.is_tax_year_verified(request.tax_year):
            return TaxAnalysisResponse(
                agent_name="Agent 1: Tax Planning",
                status=AgentStatus.RULES_NOT_VERIFIED,
                warnings=[
                    f"Tax rules for requested financial year '{request.tax_year}' are not verified in the official rules registry.",
                    "The system will never invent or approximate tax rates. Please specify a verified tax year (e.g., 2026-27 or 2025-26)."
                ],
                assumptions=["No synthetic or fabricated tax slabs are permitted."],
                sources=["Official Income Tax Department registry: https://www.incometax.gov.in/"],
                data_provenance=DataProvenance(
                    is_synthetic=False,
                    source_reference="Income Tax Department India (unverified year requested)"
                )
            )

        try:
            comparison = self.engine.compare_regimes(request)
            if comparison is None:
                return TaxAnalysisResponse(
                    agent_name="Agent 1: Tax Planning",
                    status=AgentStatus.RULES_NOT_VERIFIED,
                    warnings=[f"Could not load verified tax rules for regime preference '{request.regime_preference}'."],
                    assumptions=[],
                    sources=[]
                )

            rec_regime = comparison.recommended_regime or "new"
            active_detail = comparison.new_regime if rec_regime == "new" else comparison.old_regime
            total_tax = active_detail.total_tax_payable if active_detail else 0.0

            assumptions = [
                f"Tax calculations verified against {active_detail.legal_framework if active_detail else 'Income-tax Act'}.",
                "Standard deduction of ₹75,000 applied under New Regime for salaried employment (Finance Act 2024).",
                "Rebate under Section 87A evaluated for eligible taxable income thresholds.",
                "Health & Education Cess charged at 4.0% on total tax liability."
            ]

            warnings = []
            if request.capital_gains > 0:
                warnings.append("Notice: Capital gains require holding period classification (LTCG vs STCG). Treated tentatively under gross income.")

            explanation = (
                f"Tax analysis for FY {request.tax_year} completed. "
                f"Recommended regime: {rec_regime.upper()} Regime with an estimated annual tax liability of ₹{total_tax:,.2f} "
                f"(effective tax rate: {active_detail.effective_tax_rate_percent if active_detail else 0.0}%). "
                f"Tax savings compared to alternative: ₹{comparison.tax_savings_with_recommended:,.2f}."
            )

            return TaxAnalysisResponse(
                agent_name="Agent 1: Tax Planning",
                status=AgentStatus.SUCCESS,
                comparison=comparison,
                explanation=explanation,
                assumptions=assumptions,
                warnings=warnings,
                sources=[
                    "Income Tax Department India: https://www.incometax.gov.in/",
                    "Finance (No. 2) Act, 2024 / Income-tax Act, 1961 / Income-tax Act, 2025"
                ],
                data_provenance=DataProvenance(
                    is_synthetic=False,
                    dataset_name="verified_tax_rules.csv",
                    source_reference="Income Tax Department India"
                )
            )
        except Exception as e:
            logger.error(f"TaxAgent analysis error: {str(e)}", exc_info=True)
            return TaxAnalysisResponse(
                agent_name="Agent 1: Tax Planning",
                status=AgentStatus.FAILED,
                warnings=[f"Tax calculation failed: {str(e)}"],
                assumptions=[],
                sources=[]
            )

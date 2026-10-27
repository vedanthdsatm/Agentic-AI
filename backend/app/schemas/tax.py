from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from app.schemas.common import AgentResult, AgentStatus, DataProvenance

class TaxAnalysisRequest(BaseModel):
    profile_id: Optional[str] = None
    tax_year: str = Field(default="2026-27", description="e.g. 2026-27, 2025-26, 2024-25")
    regime_preference: str = Field(default="compare", description="new, old, compare")
    annual_salary_or_business_income: float = Field(..., ge=0.0)
    other_income: float = Field(default=0.0, ge=0.0)
    employment_type: str = Field(default="salaried") # salaried, self_employed, business_owner, retired
    age: int = Field(default=35, ge=18, le=120)
    
    # Claimed deductions
    deduction_80c_claimed: float = Field(default=0.0, ge=0.0)
    other_eligible_deductions: float = Field(default=0.0, ge=0.0)
    hra_received: float = Field(default=0.0, ge=0.0)
    rent_paid: float = Field(default=0.0, ge=0.0)
    home_loan_interest: float = Field(default=0.0, ge=0.0)
    capital_gains: float = Field(default=0.0, ge=0.0)

class TaxSlabBreakdown(BaseModel):
    slab_range: str
    rate_percent: float
    taxable_amount_in_slab: float
    tax_in_slab: float

class RegimeCalculationDetail(BaseModel):
    regime: str
    legal_framework: str # e.g. "Income-tax Act, 1961" or "Income-tax Act, 2025"
    gross_total_income: float
    standard_deduction: float
    eligible_chapter_via_deductions: float # 80C, 80D, etc.
    eligible_hra_exemption: float
    home_loan_interest_deduction: float
    total_deductions: float
    net_taxable_income: float
    slab_tax: float
    slab_breakdowns: List[TaxSlabBreakdown] = Field(default_factory=list)
    rebate_87a: float
    tax_after_rebate: float
    surcharge: float
    health_and_education_cess: float # 4%
    total_tax_payable: float
    effective_tax_rate_percent: float
    marginal_tax_rate_percent: float
    rule_version_reference: str
    official_source_url: str

class TaxComparisonResult(BaseModel):
    old_regime: Optional[RegimeCalculationDetail] = None
    new_regime: Optional[RegimeCalculationDetail] = None
    recommended_regime: Optional[str] = None
    tax_savings_with_recommended: float = 0.0
    break_even_deductions_needed: Optional[float] = None
    key_differences: List[str] = Field(default_factory=list)

class TaxAnalysisResponse(AgentResult):
    comparison: Optional[TaxComparisonResult] = None
    explanation: Optional[str] = None

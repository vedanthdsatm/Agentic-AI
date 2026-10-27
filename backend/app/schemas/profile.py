from typing import Optional, List
from pydantic import BaseModel, Field

class FinancialProfile(BaseModel):
    profile_id: str
    age: int = Field(..., ge=18, le=120)
    employment_type: str = Field(..., description="salaried, self_employed, business_owner, retired")
    annual_salary_or_business_income_inr: float = Field(..., ge=0.0)
    other_income_inr: float = Field(default=0.0, ge=0.0)
    capital_gains_inr_synthetic: float = Field(default=0.0, ge=0.0)
    hra_received_inr_synthetic: float = Field(default=0.0, ge=0.0)
    rent_paid_inr_synthetic: float = Field(default=0.0, ge=0.0)
    home_loan_interest_inr_synthetic: float = Field(default=0.0, ge=0.0)
    deduction_80c_claimed_inr_synthetic: float = Field(default=0.0, ge=0.0)
    other_eligible_deductions_inr_synthetic: float = Field(default=0.0, ge=0.0)
    monthly_expenses_inr: float = Field(default=0.0, ge=0.0)
    monthly_investment_capacity_inr: float = Field(default=0.0, ge=0.0)
    tax_year_requested: str = Field(default="2026-27")
    regime_preference: str = Field(default="compare") # "new", "old", "compare"
    risk_tolerance: str = Field(default="moderate")   # "low", "moderate", "high"
    primary_goal: str = Field(default="wealth_creation")
    investment_horizon_years: int = Field(default=5, ge=1)
    data_type: str = Field(default="synthetic")

class ProfileSummary(BaseModel):
    profile_id: str
    age: int
    employment_type: str
    annual_income: float
    monthly_expenses: float
    monthly_investment_capacity: float
    risk_tolerance: str
    primary_goal: str
    tax_year: str
    regime_preference: str

class ProfileListResponse(BaseModel):
    total: int
    profiles: List[ProfileSummary]

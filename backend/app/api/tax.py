from fastapi import APIRouter
from app.schemas.tax import TaxAnalysisRequest, TaxAnalysisResponse
from app.services.tax_engine import TaxAgent
from app.services.data_loader import DataLoader

router = APIRouter(prefix="/api/tax", tags=["Tax Planning"])

agent = TaxAgent()

@router.post("/analyze", response_model=TaxAnalysisResponse)
def analyze_tax(request: TaxAnalysisRequest):
    """Run Agent 1: Tax planning and regime comparison."""
    # If profile_id provided without income, hydrate from stored profile
    if request.profile_id and request.annual_salary_or_business_income == 0:
        loader = DataLoader.get_instance()
        p = loader.get_profile(request.profile_id)
        if p:
            request.annual_salary_or_business_income = float(p.get("annual_salary_or_business_income_inr", 0.0))
            request.other_income = float(p.get("other_income_inr", 0.0))
            request.employment_type = p.get("employment_type", "salaried")
            request.age = int(p.get("age", 35))
            request.deduction_80c_claimed = float(p.get("deduction_80c_claimed_inr_synthetic", 0.0))
            request.other_eligible_deductions = float(p.get("other_eligible_deductions_inr_synthetic", 0.0))
            request.hra_received = float(p.get("hra_received_inr_synthetic", 0.0))
            request.rent_paid = float(p.get("rent_paid_inr_synthetic", 0.0))
            request.home_loan_interest = float(p.get("home_loan_interest_inr_synthetic", 0.0))
            request.tax_year = p.get("tax_year_requested", request.tax_year)
            request.regime_preference = p.get("regime_preference", request.regime_preference)

    response = agent.analyze(request)
    return response

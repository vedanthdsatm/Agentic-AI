import pytest
from app.schemas.common import AgentResult, AgentStatus, DataProvenance
from app.schemas.profile import FinancialProfile
from app.schemas.tax import TaxAnalysisRequest
from app.schemas.portfolio import PortfolioAnalyzeRequest

def test_agent_result_contract():
    res = AgentResult(
        agent_name="Agent 1",
        status=AgentStatus.SUCCESS,
        result={"estimated_tax": 45000.0},
        assumptions=["Standard deduction applied"],
        warnings=[],
        sources=["Income-tax Act, 1961"]
    )
    assert res.agent_name == "Agent 1"
    assert res.status == AgentStatus.SUCCESS
    assert res.data_provenance.is_synthetic is True

def test_financial_profile_validation():
    profile = FinancialProfile(
        profile_id="U00001",
        age=30,
        employment_type="salaried",
        annual_salary_or_business_income_inr=1200000.0,
        monthly_expenses_inr=50000.0,
        monthly_investment_capacity_inr=30000.0
    )
    assert profile.profile_id == "U00001"
    assert profile.annual_salary_or_business_income_inr == 1200000.0

def test_profile_validation_rejects_negative_income():
    with pytest.raises(Exception):
        FinancialProfile(
            profile_id="U00001",
            age=30,
            employment_type="salaried",
            annual_salary_or_business_income_inr=-1000.0
        )

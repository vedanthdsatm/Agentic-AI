import pytest
from app.services.tax_engine import TaxEngine, TaxAgent, TaxRulesRegistry
from app.schemas.tax import TaxAnalysisRequest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_tax_rules_registry():
    registry = TaxRulesRegistry()
    assert registry.is_tax_year_verified("2026-27") is True
    assert registry.is_tax_year_verified("2025-26") is True
    assert registry.is_tax_year_verified("1998-99") is False

def test_new_regime_rebate_and_standard_deduction():
    # Salaried individual with 7,50,000 salary:
    # Standard deduction: 75,000 -> Net taxable: 6,75,000
    # Net taxable <= 7,00,000, so rebate u/s 87A reduces tax to 0.0
    engine = TaxEngine()
    req = TaxAnalysisRequest(
        annual_salary_or_business_income=750000.0,
        tax_year="2026-27",
        employment_type="salaried"
    )
    detail = engine.calculate_regime_tax(req, regime="new")
    assert detail is not None
    assert detail.standard_deduction == 75000.0
    assert detail.net_taxable_income == 675000.0
    assert detail.rebate_87a == detail.slab_tax
    assert detail.total_tax_payable == 0.0

def test_old_regime_deductions_capping():
    # Salaried with 12,00,000 salary, claiming 2,00,000 in 80C
    # 80C should be capped at 1,50,000. Std deduction 50,000.
    engine = TaxEngine()
    req = TaxAnalysisRequest(
        annual_salary_or_business_income=1200000.0,
        tax_year="2026-27",
        employment_type="salaried",
        deduction_80c_claimed=200000.0
    )
    detail = engine.calculate_regime_tax(req, regime="old")
    assert detail is not None
    assert detail.standard_deduction == 50000.0
    assert detail.eligible_chapter_via_deductions == 150000.0 # capped
    assert detail.total_deductions == 200000.0
    assert detail.net_taxable_income == 1000000.0

def test_hra_exemption_logic():
    engine = TaxEngine()
    # Salary = 600,000, HRA received = 150,000, Rent paid = 180,000
    # Excess rent over 10% = 180,000 - 60,000 = 120,000
    # 50% salary = 300,000. Least is 120,000
    hra_ex = engine.compute_hra_exemption(
        annual_salary=600000.0,
        hra_received=150000.0,
        rent_paid=180000.0,
        is_metro=True
    )
    assert hra_ex == 120000.0

def test_unverified_tax_year_refusal():
    agent = TaxAgent()
    req = TaxAnalysisRequest(
        annual_salary_or_business_income=1000000.0,
        tax_year="2040-41" # Unverified year
    )
    res = agent.analyze(req)
    assert res.status.value == "rules_not_verified"
    assert "not verified" in res.warnings[0]
    assert res.comparison is None

def test_tax_comparison_and_savings():
    engine = TaxEngine()
    req = TaxAnalysisRequest(
        annual_salary_or_business_income=1500000.0,
        tax_year="2026-27",
        employment_type="salaried",
        deduction_80c_claimed=150000.0,
        other_eligible_deductions=50000.0
    )
    comp = engine.compare_regimes(req)
    assert comp is not None
    assert comp.recommended_regime in ["new", "old"]
    assert comp.old_regime is not None
    assert comp.new_regime is not None
    assert comp.tax_savings_with_recommended >= 0.0

def test_tax_api_endpoint():
    res = client.post("/api/tax/analyze", json={
        "annual_salary_or_business_income": 1200000.0,
        "tax_year": "2026-27",
        "employment_type": "salaried"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "success"
    assert "comparison" in data
    assert data["comparison"]["recommended_regime"] is not None

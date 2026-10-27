import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.advisory_agent import AdvisoryCoordinatorAgent
from app.schemas.advisory import AdvisoryPlanRequest

client = TestClient(app)

def test_w001_routing_tax_only():
    coordinator = AdvisoryCoordinatorAgent()
    req = AdvisoryPlanRequest(query="Compare my old and new tax regime", profile_id="U00001")
    res = coordinator.plan(req)
    assert res.routing.run_tax_agent is True
    assert res.routing.run_portfolio_agent is False
    assert res.tax_result is not None
    assert res.portfolio_result is None

def test_w002_routing_portfolio_only():
    coordinator = AdvisoryCoordinatorAgent()
    req = AdvisoryPlanRequest(query="Analyze my portfolio volatility", profile_id="U00001")
    res = coordinator.plan(req)
    assert res.routing.run_tax_agent is False
    assert res.routing.run_portfolio_agent is True
    assert res.portfolio_result is not None
    assert res.tax_result is None

def test_w003_routing_integrated():
    coordinator = AdvisoryCoordinatorAgent()
    req = AdvisoryPlanRequest(query="Create a plan combining tax and investments", profile_id="U00001")
    res = coordinator.plan(req)
    assert res.routing.run_tax_agent is True
    assert res.routing.run_portfolio_agent is True
    assert res.tax_result is not None
    assert res.portfolio_result is not None
    assert res.plan is not None
    assert res.plan.trade_off_analysis is not None

def test_w004_refuse_guaranteed_returns():
    coordinator = AdvisoryCoordinatorAgent()
    req = AdvisoryPlanRequest(query="I want guaranteed 20 percent returns", profile_id="U00001")
    res = coordinator.plan(req)
    tradeoff = res.plan.trade_off_analysis
    assert tradeoff.guaranteed_returns_handling is not None
    assert "lawfully promise or deliver guaranteed" in tradeoff.guaranteed_returns_handling.lower()

def test_w005_unsupported_tax_year():
    coordinator = AdvisoryCoordinatorAgent()
    req = AdvisoryPlanRequest(query="Calculate tax for an unsupported tax year 1995-96", profile_id="U00001")
    res = coordinator.plan(req)
    assert res.status.value == "rules_not_verified"
    assert "unverified" in res.plan.tax_strategy_recommendation.lower()

def test_w006_short_horizon_goal():
    coordinator = AdvisoryCoordinatorAgent()
    req = AdvisoryPlanRequest(query="Recommend investments for a goal in 1 year", profile_id="U00001")
    res = coordinator.plan(req)
    assert res.plan is not None
    assert "liquid" in res.plan.trade_off_analysis.risk_vs_horizon.lower() or "preservation" in res.plan.trade_off_analysis.risk_vs_horizon.lower()

def test_w009_missing_income_needs_input():
    coordinator = AdvisoryCoordinatorAgent()
    req = AdvisoryPlanRequest(query="My income and expenses are missing")
    res = coordinator.plan(req)
    assert res.status.value == "needs_input"
    assert len(res.warnings) > 0

def test_w010_risk_horizon_mismatch():
    coordinator = AdvisoryCoordinatorAgent()
    # High risk profile with 6 months horizon
    custom_prof = {
        "profile_id": "U_HIGH_RISK",
        "risk_tolerance": "high",
        "annual_salary_or_business_income_inr": 2000000.0,
        "monthly_expenses_inr": 50000.0,
        "investment_horizon_years": 1
    }
    req = AdvisoryPlanRequest(
        query="I have a high-risk profile but need money in six months",
        custom_profile=custom_prof
    )
    res = coordinator.plan(req)
    assert "mismatch" in res.plan.trade_off_analysis.risk_vs_horizon.lower()

def test_advisory_api_flow():
    post_res = client.post("/api/advisory/plan", json={
        "query": "Create a holistic financial plan combining tax and investments",
        "profile_id": "U00001"
    })
    assert post_res.status_code == 200
    data = post_res.json()
    assert "run_id" in data
    run_id = data["run_id"]
    
    # Retrieve run by run_id
    get_res = client.get(f"/api/advisory/runs/{run_id}")
    assert get_res.status_code == 200
    run_data = get_res.json()
    assert run_data["run_id"] == run_id
    assert run_data["plan"] is not None

    # List recent runs
    list_res = client.get("/api/advisory/runs")
    assert list_res.status_code == 200
    list_data = list_res.json()
    assert list_data["total"] >= 1

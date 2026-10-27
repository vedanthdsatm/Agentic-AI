import pytest
import numpy as np
from app.services.portfolio_engine import PortfolioEngine, PortfolioAgent
from app.schemas.portfolio import HoldingItem, PortfolioAnalyzeRequest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_portfolio_engine_metrics_computation():
    engine = PortfolioEngine()
    holdings = [
        HoldingItem(asset_code="SYN_EQ_BROAD_MARKET", units=10.0),
        HoldingItem(asset_code="SYN_GOVT_BOND", units=50.0),
        HoldingItem(asset_code="SYN_GOLD", units=20.0),
    ]
    metrics = engine.compute_metrics_for_holdings(holdings)
    
    assert metrics.total_portfolio_value > 0
    assert isinstance(metrics.annualized_return_percent, float)
    assert metrics.annualized_volatility_percent > 0
    assert metrics.max_drawdown_percent <= 0 # Drawdown is non-positive
    assert len(metrics.asset_allocations) == 3
    assert abs(sum(a.weight_percent for a in metrics.asset_allocations) - 100.0) < 0.5
    
    # Check correlation matrix
    corr = metrics.correlation_matrix
    assert "SYN_EQ_BROAD_MARKET" in corr
    assert abs(corr["SYN_EQ_BROAD_MARKET"]["SYN_EQ_BROAD_MARKET"] - 1.0) < 1e-4

def test_portfolio_optimization_constraints():
    engine = PortfolioEngine()
    holdings = [
        HoldingItem(asset_code="SYN_EQ_BROAD_MARKET", units=10.0),
        HoldingItem(asset_code="SYN_GOVT_BOND", units=50.0),
    ]
    opt = engine.optimize_portfolio(
        current_holdings=holdings,
        objective="max_sharpe",
        min_weight_pct=0.0,
        max_weight_pct=40.0
    )
    
    # Verify allocations sum to 100%
    total_target_w = sum(a.target_weight_percent for a in opt.allocations)
    assert abs(total_target_w - 100.0) < 0.5
    
    # Verify max weight constraint is respected
    for alloc in opt.allocations:
        assert alloc.target_weight_percent <= 40.5
        assert alloc.target_weight_percent >= -0.01

def test_goal_feasibility_evaluation():
    engine = PortfolioEngine()
    eval_res = engine.evaluate_goal_feasibility(
        goal_id="G_TEST",
        goal_type="house_purchase",
        target_amount_nominal=5000000.0,
        horizon_years=5,
        inflation_pct=6.0,
        monthly_capacity=90000.0 # Exceeds required baseline SIP of ~83,381
    )
    assert eval_res.target_amount_inflation_adjusted > 5000000.0
    assert eval_res.monthly_sip_required_baseline > 0
    assert eval_res.is_feasible_with_current_capacity is True
    assert eval_res.feasibility_status == "Fully Achievable"

    # Test under capacity
    eval_short = engine.evaluate_goal_feasibility(
        goal_id="G_TEST_SHORT",
        goal_type="house_purchase",
        target_amount_nominal=5000000.0,
        horizon_years=5,
        inflation_pct=6.0,
        monthly_capacity=80000.0
    )
    assert eval_short.is_feasible_with_current_capacity is False
    assert eval_short.feasibility_status == "Requires Higher Allocation"

def test_short_horizon_goal_warning():
    engine = PortfolioEngine()
    eval_res = engine.evaluate_goal_feasibility(
        goal_id="G_SHORT",
        goal_type="emergency_fund",
        target_amount_nominal=300000.0,
        horizon_years=1, # short horizon
        inflation_pct=5.0,
        monthly_capacity=10000.0
    )
    # Must flag short horizon warning
    has_warning = any("Short investment horizon" in r for r in eval_res.recommendations)
    assert has_warning is True

def test_portfolio_agent_with_profile():
    agent = PortfolioAgent()
    req = PortfolioAnalyzeRequest(profile_id="U00001", risk_tolerance="moderate")
    res = agent.analyze(req)
    assert res.agent_name == "Agent 2: Portfolio Management"
    assert res.status.value == "success"
    assert res.metrics is not None
    assert res.optimization is not None
    assert len(res.scenarios) == 3

def test_portfolio_api_endpoints():
    res = client.post("/api/portfolio/analyze", json={"profile_id": "U00001"})
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "success"
    assert "metrics" in data
    assert "optimization" in data

    res_opt = client.post("/api/portfolio/optimize", json={"profile_id": "U00001", "target_objective": "min_volatility"})
    assert res_opt.status_code == 200
    data_opt = res_opt.json()
    assert data_opt["objective"] == "min_volatility"
    assert "allocations" in data_opt

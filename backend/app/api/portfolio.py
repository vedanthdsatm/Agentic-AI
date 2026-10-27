from fastapi import APIRouter, HTTPException
from typing import Dict, Any
from app.schemas.portfolio import (
    PortfolioAnalyzeRequest,
    PortfolioOptimizeRequest,
    PortfolioAnalysisResponse,
    OptimizationResult
)
from app.services.portfolio_engine import PortfolioAgent, PortfolioEngine

router = APIRouter(prefix="/api/portfolio", tags=["Portfolio"])

agent = PortfolioAgent()

@router.post("/analyze", response_model=PortfolioAnalysisResponse)
def analyze_portfolio(request: PortfolioAnalyzeRequest):
    """Run Agent 2: Portfolio analysis and metric computation."""
    response = agent.analyze(request)
    return response

@router.post("/optimize", response_model=OptimizationResult)
def optimize_portfolio(request: PortfolioOptimizeRequest):
    """Run Mean-Variance Optimization on user holdings with explicit constraints."""
    engine = PortfolioEngine()
    
    holdings = request.current_holdings or []
    if not holdings and request.profile_id:
        raw = engine.loader.get_holdings(request.profile_id)
        from app.schemas.portfolio import HoldingItem
        holdings = [
            HoldingItem(
                asset_code=h["asset_code"],
                units=float(h["units_synthetic"]),
                current_value=float(h.get("current_value_synthetic", 0.0))
            )
            for h in raw
        ]

    result = engine.optimize_portfolio(
        current_holdings=holdings,
        objective=request.target_objective,
        target_return=request.target_annual_return_percent,
        allowed_assets=request.allow_assets,
        min_weight_pct=request.min_weight_percent,
        max_weight_pct=request.max_weight_percent,
        transaction_cost_pct=request.rebalancing_transaction_cost_percent
    )
    return result

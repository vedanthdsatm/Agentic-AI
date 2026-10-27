from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from app.schemas.common import AgentResult, AgentStatus, DataProvenance

class HoldingItem(BaseModel):
    asset_code: str
    units: float = Field(..., ge=0.0)
    current_price: Optional[float] = None
    current_value: Optional[float] = None
    asset_class: Optional[str] = None

class PortfolioAnalyzeRequest(BaseModel):
    profile_id: Optional[str] = None
    holdings: Optional[List[HoldingItem]] = None
    benchmark_code: str = Field(default="SYN_EQ_BROAD_MARKET")
    risk_tolerance: str = Field(default="moderate") # low, moderate, high
    monthly_investment_capacity: float = Field(default=0.0, ge=0.0)
    investment_horizon_years: int = Field(default=5, ge=1)

class AssetAllocationWeight(BaseModel):
    asset_code: str
    asset_class: str
    weight_percent: float
    current_value: float

class PortfolioMetrics(BaseModel):
    total_portfolio_value: float
    annualized_return_percent: float
    annualized_volatility_percent: float
    sharpe_ratio: float
    max_drawdown_percent: float
    asset_allocations: List[AssetAllocationWeight]
    correlation_matrix: Dict[str, Dict[str, float]]
    historical_benchmark_return_percent: Optional[float] = None
    beta_to_benchmark: Optional[float] = None

class PortfolioOptimizeRequest(BaseModel):
    profile_id: Optional[str] = None
    current_holdings: Optional[List[HoldingItem]] = None
    target_objective: str = Field(default="max_sharpe") # "max_sharpe", "min_volatility", "target_return"
    target_annual_return_percent: Optional[float] = None
    risk_tolerance: str = Field(default="moderate")
    allow_assets: Optional[List[str]] = None
    min_weight_percent: float = Field(default=0.0, ge=0.0, le=100.0)
    max_weight_percent: float = Field(default=40.0, ge=0.0, le=100.0)
    rebalancing_transaction_cost_percent: float = Field(default=0.2, ge=0.0) # e.g. 0.2%

class OptimizedAllocation(BaseModel):
    asset_code: str
    asset_class: str
    current_weight_percent: float
    target_weight_percent: float
    target_value: float
    change_value: float
    action: str # "BUY", "SELL", "HOLD"

class OptimizationResult(BaseModel):
    objective: str
    expected_annual_return_percent: float
    expected_annual_volatility_percent: float
    expected_sharpe_ratio: float
    estimated_turnover_percent: float
    estimated_transaction_cost: float
    allocations: List[OptimizedAllocation]

class ScenarioProjection(BaseModel):
    scenario_name: str # "Conservative", "Baseline", "Optimistic"
    projected_annual_return_percent: float
    projected_final_value: float
    total_invested_capital: float
    net_wealth_gain: float
    yearly_trajectory: List[Dict[str, float]]

class PortfolioAnalysisResponse(AgentResult):
    metrics: Optional[PortfolioMetrics] = None
    optimization: Optional[OptimizationResult] = None
    scenarios: List[ScenarioProjection] = Field(default_factory=list)
    explanation: Optional[str] = None

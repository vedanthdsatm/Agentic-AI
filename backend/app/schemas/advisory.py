from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from app.schemas.common import AgentResult, AgentStatus, DataProvenance
from app.schemas.tax import TaxAnalysisResponse
from app.schemas.portfolio import PortfolioAnalysisResponse
from app.schemas.goal import GoalFeasibilityResult

class AdvisoryPlanRequest(BaseModel):
    query: str = Field(..., description="User's natural language planning request or question")
    profile_id: Optional[str] = None
    custom_profile: Optional[Dict[str, Any]] = None
    custom_holdings: Optional[List[Dict[str, Any]]] = None
    force_run_agent1: Optional[bool] = None
    force_run_agent2: Optional[bool] = None

class AgentRoutingDecision(BaseModel):
    user_query: str
    run_tax_agent: bool
    run_portfolio_agent: bool
    routing_reasoning: str
    identified_intent: str

class TradeOffAnalysis(BaseModel):
    tax_vs_liquidity: str
    risk_vs_horizon: str
    guaranteed_returns_handling: Optional[str] = None
    rebalancing_tradeoffs: str

class ConsolidatedPlan(BaseModel):
    executive_summary: str
    tax_strategy_recommendation: Optional[str] = None
    portfolio_strategy_recommendation: Optional[str] = None
    goal_achievement_roadmap: List[str] = Field(default_factory=list)
    action_items_priority_ordered: List[str] = Field(default_factory=list)
    trade_off_analysis: Optional[TradeOffAnalysis] = None
    synthetic_data_disclosure: str
    disclaimer: str

class AdvisoryPlanResponse(AgentResult):
    run_id: str
    routing: AgentRoutingDecision
    tax_result: Optional[TaxAnalysisResponse] = None
    portfolio_result: Optional[PortfolioAnalysisResponse] = None
    goal_evaluations: List[GoalFeasibilityResult] = Field(default_factory=list)
    plan: Optional[ConsolidatedPlan] = None
    traceable_sources: List[str] = Field(default_factory=list)

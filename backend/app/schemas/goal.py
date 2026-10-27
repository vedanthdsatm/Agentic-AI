from typing import Optional, List, Dict
from pydantic import BaseModel, Field

class GoalSchema(BaseModel):
    goal_id: str
    profile_id: str
    goal_type: str
    target_amount_inr: float = Field(..., gt=0.0)
    target_date: str
    horizon_years: int = Field(..., ge=1)
    priority: str = Field(default="medium") # high, medium, low
    inflation_assumption_percent: float = Field(default=6.0, ge=0.0)
    data_type: str = Field(default="synthetic")

class GoalFeasibilityResult(BaseModel):
    goal_id: str
    goal_type: str
    target_amount_nominal: float
    target_amount_inflation_adjusted: float
    monthly_sip_required_conservative: float
    monthly_sip_required_baseline: float
    monthly_sip_required_optimistic: float
    is_feasible_with_current_capacity: bool
    capacity_shortfall_or_surplus_inr: float
    feasibility_status: str # "Fully Achievable", "Requires Higher Allocation", "High Shortfall"
    recommendations: List[str]

class GoalListResponse(BaseModel):
    profile_id: str
    total_goals: int
    goals: List[GoalSchema]
    feasibility_evaluations: List[GoalFeasibilityResult] = Field(default_factory=list)

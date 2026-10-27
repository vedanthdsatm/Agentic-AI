from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from app.services.data_loader import DataLoader
from app.schemas.goal import GoalSchema, GoalListResponse

router = APIRouter(prefix="/api/goals", tags=["Goals"])

@router.get("/{profile_id}", response_model=GoalListResponse)
def get_user_goals(profile_id: str):
    """Retrieve all financial goals associated with a user profile."""
    loader = DataLoader.get_instance()
    records = loader.get_goals(profile_id)
    if not records and not loader.get_profile(profile_id):
        raise HTTPException(status_code=404, detail=f"Profile '{profile_id}' not found.")
    
    goals = [
        GoalSchema(
            goal_id=r["goal_id"],
            profile_id=r["profile_id"],
            goal_type=r["goal_type"],
            target_amount_inr=float(r["target_amount_inr"]),
            target_date=str(r["target_date"]),
            horizon_years=int(r["horizon_years"]),
            priority=r.get("priority", "medium"),
            inflation_assumption_percent=float(r.get("inflation_assumption_percent_synthetic", 6.0)),
            data_type=r.get("data_type", "synthetic")
        )
        for r in records
    ]
    return GoalListResponse(profile_id=profile_id, total_goals=len(goals), goals=goals)

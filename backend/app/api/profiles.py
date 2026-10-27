from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List
from app.services.data_loader import DataLoader
from app.schemas.profile import ProfileListResponse, ProfileSummary, FinancialProfile

router = APIRouter(prefix="/api/profiles", tags=["Profiles"])

@router.get("", response_model=ProfileListResponse)
def list_profiles(limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0)):
    """List financial profiles with pagination."""
    loader = DataLoader.get_instance()
    total, records = loader.list_profiles(limit=limit, offset=offset)
    summaries = [
        ProfileSummary(
            profile_id=r["profile_id"],
            age=int(r["age"]),
            employment_type=r["employment_type"],
            annual_income=float(r["annual_salary_or_business_income_inr"]),
            monthly_expenses=float(r.get("monthly_expenses_inr", 0.0)),
            monthly_investment_capacity=float(r.get("monthly_investment_capacity_inr", 0.0)),
            risk_tolerance=r.get("risk_tolerance", "moderate"),
            primary_goal=r.get("primary_goal", "wealth_creation"),
            tax_year=r.get("tax_year_requested", "2026-27"),
            regime_preference=r.get("regime_preference", "compare")
        )
        for r in records
    ]
    return ProfileListResponse(total=total, profiles=summaries)

@router.get("/{profile_id}", response_model=FinancialProfile)
def get_profile(profile_id: str):
    """Retrieve complete financial profile details by profile ID."""
    loader = DataLoader.get_instance()
    p = loader.get_profile(profile_id)
    if not p:
        raise HTTPException(status_code=404, detail=f"Profile '{profile_id}' not found.")
    return FinancialProfile(**p)

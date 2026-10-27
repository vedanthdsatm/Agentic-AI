from fastapi import APIRouter
from typing import List, Dict, Any
from app.services.data_loader import DataLoader

router = APIRouter(prefix="/api/funds", tags=["Mutual Funds"])

@router.get("")
def list_funds():
    """List synthetic mutual fund schemes with synthetic disclaimers."""
    loader = DataLoader.get_instance()
    mf_df = loader.get_mutual_funds_df()
    return {
        "is_synthetic": True,
        "disclaimer": "These mutual funds are fictional synthetic schemes for algorithm testing only.",
        "funds": mf_df.to_dict(orient="records")
    }

from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
from app.schemas.advisory import AdvisoryPlanRequest, AdvisoryPlanResponse
from app.services.advisory_agent import AdvisoryCoordinatorAgent, ADVISORY_RUNS

router = APIRouter(prefix="/api/advisory", tags=["Investment Advisory Coordinator"])

coordinator = AdvisoryCoordinatorAgent()

@router.post("/plan", response_model=AdvisoryPlanResponse)
def create_advisory_plan(request: AdvisoryPlanRequest):
    """Run Agent 3: Coordinates Agent 1 and Agent 2, evaluates trade-offs, and generates plan."""
    response = coordinator.plan(request)
    return response

@router.get("/runs/{run_id}", response_model=AdvisoryPlanResponse)
def get_advisory_run(run_id: str):
    """Retrieve an existing advisory run by run_id."""
    run = coordinator.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f"Advisory run '{run_id}' not found.")
    return run

@router.get("/runs")
def list_recent_runs():
    """List recent advisory runs for the dashboard."""
    runs = list(ADVISORY_RUNS.values())
    summaries = [
        {
            "run_id": r.run_id,
            "agent_name": r.agent_name,
            "status": r.status.value,
            "routing": r.routing.dict() if r.routing else None,
            "executive_summary": r.plan.executive_summary if r.plan else None,
            "tax_recommended": r.tax_result.comparison.recommended_regime if (r.tax_result and r.tax_result.comparison) else None,
            "portfolio_value": r.portfolio_result.metrics.total_portfolio_value if (r.portfolio_result and r.portfolio_result.metrics) else None,
        }
        for r in runs[-10:] # last 10 runs
    ]
    return {"total": len(runs), "runs": summaries}

from fastapi import APIRouter, HTTPException, Query, Response
from app.api.advisory import coordinator
from app.services.report_generator import generate_pdf_report

router = APIRouter(prefix="/api/reports", tags=["Reports"])

@router.get("/{run_id}")
def get_report(run_id: str, format: str = Query("pdf", description="pdf or json")):
    """
    Download a formatted PDF or JSON report for a given advisory run ID.
    Includes profile summary, tax analysis, portfolio analysis, goal scenarios, and synthetic warnings.
    """
    run = coordinator.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f"Advisory run '{run_id}' not found.")

    if format.lower() == "json":
        return run

    pdf_bytes = generate_pdf_report(run)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=financial_plan_{run_id}.pdf"
        }
    )

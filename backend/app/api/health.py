from fastapi import APIRouter
from app.config import settings
from app.services.data_loader import DataLoader
from app.services.llm_provider import get_llm_provider

router = APIRouter(tags=["Health"])

@router.get("/health")
def get_health():
    """Health check endpoint providing data loader validation status and environment info."""
    loader = DataLoader.get_instance()
    llm = get_llm_provider()
    
    return {
        "status": "healthy" if loader.validation_report.get("status") != "degraded" else "degraded",
        "app_name": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "llm_provider": getattr(llm, "provider_name", "unknown"),
        "data_validation": loader.validation_report
    }

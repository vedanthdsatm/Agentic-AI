import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.db.database import init_db
from app.api import health, profiles, funds, goals, portfolio, tax, advisory, reports

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("finance_system")

from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing database tables...")
    try:
        init_db()
    except Exception as exc:
        logger.warning(f"Database initialization skipped (continuing in CSV/in-memory mode): {exc}")
    logger.info("System startup complete.")
    yield
    logger.info("System shutdown.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Production-grade AI Financial Planning System with 3 Specialized Agents",
    lifespan=lifespan
)

# CORS Middleware
allow_credentials = "*" not in settings.CORS_ORIGINS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX,
    allow_credentials=allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global safe exception handler - never expose stack traces or secrets
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception during {request.method} {request.url.path}: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "error": "InternalServerError",
            "message": "An unexpected error occurred while processing your request. Please contact support.",
            "path": request.url.path
        }
    )

# Include core routers
app.include_router(health.router)
app.include_router(profiles.router)
app.include_router(funds.router)
app.include_router(goals.router)
app.include_router(portfolio.router)
app.include_router(tax.router)
app.include_router(advisory.router)
app.include_router(reports.router)

@app.get("/")
def root():
    return {
        "message": "Agentic AI Integrated Financial Planning System API",
        "version": settings.VERSION,
        "docs_url": "/docs"
    }

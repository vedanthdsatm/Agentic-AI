import json
import os
from pathlib import Path
from typing import List, Optional
from dotenv import load_dotenv

# Base directories
BASE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BASE_DIR.parent

load_dotenv(BASE_DIR / ".env")

# Detect dataset directory
DEFAULT_DATASET_DIR = REPO_ROOT / "agentic_finance_project_dataset"
if not DEFAULT_DATASET_DIR.exists():
    DEFAULT_DATASET_DIR = BASE_DIR / "agentic_finance_project_dataset"


def _parse_cors_origins(raw: Optional[str]) -> List[str]:
    default_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    if not raw or not raw.strip():
        return default_origins

    text = raw.strip()
    if text.startswith("["):
        try:
            parsed = json.loads(text)
            if isinstance(parsed, list):
                origins = [str(o).strip().rstrip("/") for o in parsed if str(o).strip()]
                return origins or default_origins
        except json.JSONDecodeError:
            pass

    origins = [o.strip().rstrip("/") for o in text.split(",") if o.strip()]
    return origins or default_origins


def _normalize_database_url(url: str) -> str:
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql://", 1)
    return url


class Settings:
    PROJECT_NAME: str = "Agentic AI Integrated Financial Planning System"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))

    # CORS
    CORS_ORIGINS: List[str] = _parse_cors_origins(os.getenv("CORS_ORIGINS"))
    CORS_ORIGIN_REGEX: Optional[str] = (
        os.getenv("CORS_ORIGIN_REGEX")
        or (r"https://.*\.vercel\.app" if ENVIRONMENT == "production" else None)
    )

    # Database URL
    DATABASE_URL: str = _normalize_database_url(
        os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR}/financial_system.db")
    )

    # Dataset Directory
    DATASET_DIR: Path = Path(os.getenv("DATASET_DIR", str(DEFAULT_DATASET_DIR)))

    # AI LLM Provider Configuration
    LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "mock").lower()  # "gemini", "openai", "mock"
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    LLM_MODEL: str = os.getenv("LLM_MODEL", "gemini-1.5-flash")
    LLM_TIMEOUT_SECONDS: float = float(os.getenv("LLM_TIMEOUT_SECONDS", "30.0"))


settings = Settings()

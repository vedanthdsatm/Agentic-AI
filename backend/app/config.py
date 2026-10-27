import os
from pathlib import Path
from typing import List

# Base directories
BASE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BASE_DIR.parent

# Detect dataset directory
DEFAULT_DATASET_DIR = REPO_ROOT / "agentic_finance_project_dataset"
if not DEFAULT_DATASET_DIR.exists():
    DEFAULT_DATASET_DIR = BASE_DIR / "agentic_finance_project_dataset"

class Settings:
    PROJECT_NAME: str = "Agentic AI Integrated Financial Planning System"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "*"
    ]
    
    # Database URL
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR}/financial_system.db")
    
    # Dataset Directory
    DATASET_DIR: Path = Path(os.getenv("DATASET_DIR", str(DEFAULT_DATASET_DIR)))
    
    # AI LLM Provider Configuration
    LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "mock").lower() # "gemini", "openai", "mock"
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    LLM_MODEL: str = os.getenv("LLM_MODEL", "gemini-1.5-flash")
    LLM_TIMEOUT_SECONDS: float = float(os.getenv("LLM_TIMEOUT_SECONDS", "30.0"))

settings = Settings()

from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

class AgentStatus(str, Enum):
    SUCCESS = "success"
    NEEDS_INPUT = "needs_input"
    RULES_NOT_VERIFIED = "rules_not_verified"
    INSUFFICIENT_DATA = "insufficient_data"
    FAILED = "failed"

class DataProvenance(BaseModel):
    is_synthetic: bool = True
    dataset_name: Optional[str] = None
    source_reference: Optional[str] = None
    effective_date_or_range: Optional[str] = None
    warning_statement: Optional[str] = (
        "Notice: Synthetic financial data is used for algorithmic simulation and testing only. "
        "It does not represent real securities, audited tax returns, or actual market performance."
    )

class AgentResult(BaseModel):
    agent_name: str
    status: AgentStatus
    result: Optional[Dict[str, Any]] = None
    assumptions: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
    sources: List[str] = Field(default_factory=list)
    data_provenance: DataProvenance = Field(default_factory=DataProvenance)

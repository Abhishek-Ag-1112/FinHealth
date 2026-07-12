"""
Health Score database model.
"""

from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Any


class HealthScoreInDB(BaseModel):
    """Represents a health score row in the health_scores table.
    This table is INSERT-ONLY — no updates or deletes allowed."""
    id: str
    msme_id: str
    composite_score: float
    cash_flow_score: float
    gst_compliance_score: float
    upi_velocity_score: float
    epfo_score: float
    debt_ratio_score: float
    default_probability: float
    shap_values: Optional[dict[str, Any]] = None
    claude_explanation: Optional[str] = None
    model_version: str = "v1.0"
    computed_at: datetime

    model_config = {"from_attributes": True}

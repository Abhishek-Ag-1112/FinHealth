"""
Score request/response schemas.
"""

from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Any
from enum import Enum


class RiskBand(str, Enum):
    LOW_RISK = "LOW_RISK"
    MEDIUM_RISK = "MEDIUM_RISK"
    HIGH_RISK = "HIGH_RISK"
    VERY_HIGH_RISK = "VERY_HIGH_RISK"


# ── Sub-models ────────────────────────────────────────────

class SubScores(BaseModel):
    cash_flow: float
    gst_compliance: float
    upi_velocity: float
    epfo: float
    debt_ratio: float


class ShapFactor(BaseModel):
    feature: str
    value: float
    impact: str  # "positive" or "negative"


# ── Responses ─────────────────────────────────────────────

class ScoreComputeResponse(BaseModel):
    score_id: str
    msme_id: str
    composite_score: float
    risk_band: RiskBand
    sub_scores: SubScores
    default_probability: float
    shap_values: dict[str, float]
    top_factors: list[ShapFactor]
    claude_explanation: str
    model_version: str
    computed_at: datetime
    eligible_loans: Optional[list[dict]] = []


class ScoreHistoryItem(BaseModel):
    id: str
    composite_score: float
    risk_band: RiskBand
    sub_scores: SubScores
    default_probability: float
    computed_at: datetime


class ScoreHistoryResponse(BaseModel):
    msme_id: str
    scores: list[ScoreHistoryItem]
    total: int


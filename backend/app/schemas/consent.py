"""
Consent request/response schemas.
"""

from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional
from app.models.consent import ConsentStatus, DataSourceType


# ── Requests ──────────────────────────────────────────────

class ConsentGrantRequest(BaseModel):
    msme_id: str
    data_sources: list[DataSourceType] = Field(
        ..., min_length=1,
        description="List of data sources the user consents to"
    )
    purpose: str = "Financial health score computation"


class ConsentRevokeRequest(BaseModel):
    consent_id: str


# ── Responses ─────────────────────────────────────────────

class ConsentResponse(BaseModel):
    id: str
    msme_id: str
    data_source: DataSourceType
    consent_given_at: datetime
    consent_expires_at: datetime
    purpose: str
    status: ConsentStatus


class ConsentListResponse(BaseModel):
    consents: list[ConsentResponse]
    total: int

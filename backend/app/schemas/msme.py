"""
MSME request/response schemas.
"""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


# ── Requests ──────────────────────────────────────────────

class MSMECreateRequest(BaseModel):
    business_name: str = Field(..., min_length=2, max_length=200)
    gstin: Optional[str] = Field(None, pattern=r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$")
    pan: Optional[str] = Field(None, pattern=r"^[A-Z]{5}[0-9]{4}[A-Z]{1}$")
    business_type: str = Field(
        default="retail",
        description="Type of business: retail, manufacturing, services, trading"
    )


class MSMEUpdateRequest(BaseModel):
    business_name: Optional[str] = Field(None, min_length=2, max_length=200)
    business_type: Optional[str] = None
    is_shared: Optional[bool] = None


# ── Responses ─────────────────────────────────────────────

class MSMEResponse(BaseModel):
    id: str
    owner_user_id: str
    business_name: str
    gstin: Optional[str] = None
    pan_masked: Optional[str] = None  # XXXXX1234X — never return raw PAN
    business_type: str
    created_at: datetime
    is_active: bool
    is_shared: bool = False


class MSMEListResponse(BaseModel):
    profiles: list[MSMEResponse]
    total: int

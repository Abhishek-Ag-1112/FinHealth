"""
Audit Log database model.
"""

from pydantic import BaseModel
from datetime import datetime
from enum import Enum
from typing import Optional, Any


class AuditAction(str, Enum):
    LOGIN = "LOGIN"
    REGISTER = "REGISTER"
    SCORE_COMPUTED = "SCORE_COMPUTED"
    CONSENT_GIVEN = "CONSENT_GIVEN"
    DATA_FETCHED = "DATA_FETCHED"
    MSME_CREATED = "MSME_CREATED"


class AuditLogInDB(BaseModel):
    """Represents an audit log row in the audit_logs table."""
    id: str
    actor_id: Optional[str] = None
    action: AuditAction
    resource_id: Optional[str] = None
    ip_address: Optional[str] = None
    metadata: dict[str, Any] = {}
    created_at: datetime

    model_config = {"from_attributes": True}

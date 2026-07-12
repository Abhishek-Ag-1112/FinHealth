"""
Consent record database model.
"""

from pydantic import BaseModel
from datetime import datetime
from enum import Enum
from typing import Optional


class ConsentStatus(str, Enum):
    ACTIVE = "ACTIVE"
    REVOKED = "REVOKED"
    EXPIRED = "EXPIRED"


class DataSourceType(str, Enum):
    AA = "AA"
    GST = "GST"
    UPI = "UPI"
    EPFO = "EPFO"


class ConsentRecordInDB(BaseModel):
    """Represents a consent record row in the consent_records table."""
    id: str
    msme_id: str
    data_source: DataSourceType
    consent_given_at: datetime
    consent_expires_at: datetime
    purpose: str = "Financial health score computation"
    status: ConsentStatus = ConsentStatus.ACTIVE

    model_config = {"from_attributes": True}

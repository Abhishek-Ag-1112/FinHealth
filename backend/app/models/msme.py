"""
MSME Profile database model.
"""

from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class MSMEProfileInDB(BaseModel):
    """Represents an MSME profile row in the msme_profiles table."""
    id: str
    owner_user_id: str
    business_name: str
    gstin: Optional[str] = None
    pan_encrypted: Optional[str] = None
    business_type: str = "retail"
    created_at: datetime
    is_active: bool = True

    model_config = {"from_attributes": True}

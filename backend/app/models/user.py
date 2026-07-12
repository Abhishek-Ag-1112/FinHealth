"""
User database model.
"""

from pydantic import BaseModel, EmailStr
from datetime import datetime
from enum import Enum
from typing import Optional


class UserRole(str, Enum):
    MSME_OWNER = "MSME_OWNER"
    LOAN_OFFICER = "LOAN_OFFICER"
    ADMIN = "ADMIN"


class UserInDB(BaseModel):
    """Represents a user row in the users table."""
    id: str
    email: str
    hashed_password: str
    role: UserRole = UserRole.MSME_OWNER
    totp_secret: Optional[str] = None
    is_2fa_enabled: bool = False
    created_at: datetime

    model_config = {"from_attributes": True}

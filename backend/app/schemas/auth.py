"""
Auth request/response schemas.
"""

from pydantic import BaseModel, EmailStr, Field
from app.models.user import UserRole
from typing import Optional


# ── Requests ──────────────────────────────────────────────

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    role: UserRole = UserRole.MSME_OWNER


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    totp_code: str = Field(..., min_length=6, max_length=6)


# ── Responses ─────────────────────────────────────────────

class RegisterResponse(BaseModel):
    user_id: str
    email: str
    totp_uri: str
    totp_secret: str
    message: str = "Registration successful. Scan the QR code with Google Authenticator."


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user_id: str
    email: str
    role: UserRole


class UserResponse(BaseModel):
    id: str
    email: str
    role: UserRole
    is_2fa_enabled: bool

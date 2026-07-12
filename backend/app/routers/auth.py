"""
Auth router — /api/v1/auth
Handles registration (with TOTP setup) and login (with 2FA verification).
"""

from fastapi import APIRouter, HTTPException, Request, status, Depends
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.schemas.auth import (
    RegisterRequest, RegisterResponse,
    LoginRequest, LoginResponse,
)
from app.services.auth_service import (
    hash_password, verify_password,
    generate_totp_secret, get_totp_uri, verify_totp,
    create_access_token, get_current_user,
)
from app.services.audit_service import log_action, get_client_ip
from app.models.audit import AuditAction
from app.database import get_db
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])
limiter = Limiter(key_func=get_remote_address)


@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
async def register(request: Request, body: RegisterRequest):
    """Register a new user with email/password. Returns TOTP setup URI for 2FA."""
    db = get_db()

    # Check if email already exists
    existing = db.table("users").select("id").eq("email", body.email).execute()
    if existing.data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    # Hash password and generate TOTP secret
    hashed_pw = hash_password(body.password)
    totp_secret = generate_totp_secret()
    totp_uri = get_totp_uri(totp_secret, body.email)

    # Insert user
    result = db.table("users").insert({
        "email": body.email,
        "hashed_password": hashed_pw,
        "role": body.role.value,
        "totp_secret": totp_secret,
        "is_2fa_enabled": True,
    }).execute()

    user_id = result.data[0]["id"]

    # Audit log
    await log_action(
        actor_id=user_id,
        action=AuditAction.REGISTER,
        resource_id=user_id,
        ip_address=get_client_ip(request),
        metadata={"email": body.email, "role": body.role.value},
    )

    return RegisterResponse(
        user_id=user_id,
        email=body.email,
        totp_uri=totp_uri,
        totp_secret=totp_secret,
    )


@router.post("/login", response_model=LoginResponse)
@limiter.limit("10/minute")
async def login(request: Request, body: LoginRequest):
    """Login with email + password + TOTP code. Returns JWT."""
    db = get_db()

    # Find user
    result = db.table("users").select("*").eq("email", body.email).execute()
    if not result.data:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    user = result.data[0]

    # Verify password
    if not verify_password(body.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    # Verify TOTP — mandatory
    if not user.get("totp_secret"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="2FA not set up. Please register again.",
        )

    if not verify_totp(user["totp_secret"], body.totp_code):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid TOTP code",
        )

    # Create JWT
    token, expires_in = create_access_token(
        user_id=user["id"],
        email=user["email"],
        role=user["role"],
    )

    # Audit log
    await log_action(
        actor_id=user["id"],
        action=AuditAction.LOGIN,
        resource_id=user["id"],
        ip_address=get_client_ip(request),
    )

    return LoginResponse(
        access_token=token,
        expires_in=expires_in,
        user_id=user["id"],
        email=user["email"],
        role=user["role"],
    )


@router.get("/audit-logs")
async def get_user_audit_logs(
    current_user: dict = Depends(get_current_user),
):
    """Retrieve all audit log entries for the current user."""
    db = get_db()
    logs = db.table("audit_logs").select("*").eq("actor_id", current_user["user_id"]).order("created_at", desc=True).execute()
    return logs.data


@router.post("/logout-all")
async def logout_all_devices(
    request: Request,
    current_user: dict = Depends(get_current_user),
):
    """Log out from all devices by recording a revocation trigger in audit logs."""
    # Audit log the revocation trigger
    await log_action(
        actor_id=current_user["user_id"],
        action=AuditAction.LOGIN,
        resource_id=current_user["user_id"],
        ip_address=get_client_ip(request),
        metadata={"action": "LOGOUT_ALL_DEVICES", "timestamp": datetime.now(timezone.utc).isoformat()},
    )
    return {"status": "success", "message": "Logged out from all devices"}

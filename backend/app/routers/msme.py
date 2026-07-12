"""
MSME router — /api/v1/msme
CRUD operations for MSME profiles with encryption for sensitive fields.
"""

from fastapi import APIRouter, HTTPException, Depends, Request, status
from app.schemas.msme import MSMECreateRequest, MSMEResponse, MSMEListResponse, MSMEUpdateRequest
from app.services.auth_service import get_current_user, require_role
from app.services.encryption_service import get_encryption_service
from app.services.audit_service import log_action, get_client_ip
from app.models.audit import AuditAction
from app.models.user import UserRole
from app.database import get_db
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/msme", tags=["MSME Profiles"])


@router.post("/", response_model=MSMEResponse, status_code=status.HTTP_201_CREATED)
async def create_msme_profile(
    request: Request,
    body: MSMECreateRequest,
    current_user: dict = Depends(get_current_user),
):
    """Create a new MSME profile. PAN is encrypted before storage."""
    db = get_db()
    enc = get_encryption_service()

    # Encrypt PAN if provided
    pan_encrypted = None
    pan_masked = None
    if body.pan:
        pan_encrypted = enc.encrypt(body.pan)
        pan_masked = enc.mask_pan(body.pan)

    # Insert profile
    result = db.table("msme_profiles").insert({
        "owner_user_id": current_user["user_id"],
        "business_name": body.business_name,
        "gstin": body.gstin,
        "pan_encrypted": pan_encrypted,
        "business_type": body.business_type,
        "is_active": True,
    }).execute()

    profile = result.data[0]

    # Audit log
    await log_action(
        actor_id=current_user["user_id"],
        action=AuditAction.MSME_CREATED,
        resource_id=profile["id"],
        ip_address=get_client_ip(request),
        metadata={"business_name": body.business_name},
    )

    return MSMEResponse(
        id=profile["id"],
        owner_user_id=profile["owner_user_id"],
        business_name=profile["business_name"],
        gstin=profile.get("gstin"),
        pan_masked=pan_masked,
        business_type=profile["business_type"],
        created_at=profile["created_at"],
        is_active=profile["is_active"],
        is_shared=profile.get("is_shared", False),
    )


@router.get("/{msme_id}", response_model=MSMEResponse)
async def get_msme_profile(
    msme_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get an MSME profile by ID. PAN is returned masked."""
    db = get_db()
    enc = get_encryption_service()

    result = db.table("msme_profiles").select("*").eq("id", msme_id).eq("is_active", True).execute()
    if not result.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MSME profile not found")

    profile = result.data[0]

    # Verify ownership
    if profile["owner_user_id"] != current_user["user_id"] and current_user["role"] != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    # Decrypt and mask PAN for display
    pan_masked = None
    if profile.get("pan_encrypted"):
        try:
            raw_pan = enc.decrypt(profile["pan_encrypted"])
            pan_masked = enc.mask_pan(raw_pan)
        except ValueError:
            pan_masked = "XXXX"

    return MSMEResponse(
        id=profile["id"],
        owner_user_id=profile["owner_user_id"],
        business_name=profile["business_name"],
        gstin=profile.get("gstin"),
        pan_masked=pan_masked,
        business_type=profile["business_type"],
        created_at=profile["created_at"],
        is_active=profile["is_active"],
        is_shared=profile.get("is_shared", False),
    )


@router.get("/", response_model=MSMEListResponse)
async def list_msme_profiles(
    current_user: dict = Depends(get_current_user),
):
    """List all active MSME profiles for the current user."""
    db = get_db()
    enc = get_encryption_service()

    result = db.table("msme_profiles").select("*").eq(
        "owner_user_id", current_user["user_id"]
    ).eq("is_active", True).execute()

    profiles = []
    for p in result.data:
        pan_masked = None
        if p.get("pan_encrypted"):
            try:
                raw_pan = enc.decrypt(p["pan_encrypted"])
                pan_masked = enc.mask_pan(raw_pan)
            except ValueError:
                pan_masked = "XXXX"

        profiles.append(MSMEResponse(
            id=p["id"],
            owner_user_id=p["owner_user_id"],
            business_name=p["business_name"],
            gstin=p.get("gstin"),
            pan_masked=pan_masked,
            business_type=p["business_type"],
            created_at=p["created_at"],
            is_active=p["is_active"],
            is_shared=p.get("is_shared", False),
        ))

    return MSMEListResponse(profiles=profiles, total=len(profiles))


@router.delete("/{msme_id}", status_code=status.HTTP_200_OK)
async def delete_msme_profile(
    msme_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Soft-delete an MSME profile (set is_active=False). Never hard deletes."""
    db = get_db()

    result = db.table("msme_profiles").select("*").eq("id", msme_id).execute()
    if not result.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MSME profile not found")

    profile = result.data[0]
    if profile["owner_user_id"] != current_user["user_id"] and current_user["role"] != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    # Soft delete
    db.table("msme_profiles").update({"is_active": False}).eq("id", msme_id).execute()

    return {"message": "MSME profile deactivated", "id": msme_id}


@router.put("/{msme_id}", response_model=MSMEResponse)
async def update_msme_profile(
    request: Request,
    msme_id: str,
    body: MSMEUpdateRequest,
    current_user: dict = Depends(get_current_user),
):
    """Update MSME profile parameters, such as sharing state."""
    db = get_db()
    enc = get_encryption_service()

    # Verify ownership
    result = db.table("msme_profiles").select("*").eq("id", msme_id).eq("is_active", True).execute()
    if not result.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MSME profile not found")

    profile = result.data[0]
    if profile["owner_user_id"] != current_user["user_id"] and current_user["role"] != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    update_data = {}
    if body.business_name is not None:
        update_data["business_name"] = body.business_name
    if body.business_type is not None:
        update_data["business_type"] = body.business_type
    if body.is_shared is not None:
        update_data["is_shared"] = body.is_shared

    if update_data:
        updated = db.table("msme_profiles").update(update_data).eq("id", msme_id).execute()
        profile = updated.data[0]

    pan_masked = None
    if profile.get("pan_encrypted"):
        try:
            raw_pan = enc.decrypt(profile["pan_encrypted"])
            pan_masked = enc.mask_pan(raw_pan)
        except ValueError:
            pan_masked = "XXXX"

    return MSMEResponse(
        id=profile["id"],
        owner_user_id=profile["owner_user_id"],
        business_name=profile["business_name"],
        gstin=profile.get("gstin"),
        pan_masked=pan_masked,
        business_type=profile["business_type"],
        created_at=profile["created_at"],
        is_active=profile["is_active"],
        is_shared=profile.get("is_shared", False),
    )


@router.get("/lender/shared", response_model=MSMEListResponse)
async def list_shared_profiles(
    current_user: dict = Depends(require_role(UserRole.LOAN_OFFICER, UserRole.ADMIN)),
):
    """List all profiles shared by MSME owners for Loan Officers to review."""
    db = get_db()
    enc = get_encryption_service()

    result = db.table("msme_profiles").select("*").eq("is_shared", True).eq("is_active", True).execute()

    profiles = []
    for p in result.data:
        pan_masked = None
        if p.get("pan_encrypted"):
            try:
                raw_pan = enc.decrypt(p["pan_encrypted"])
                pan_masked = enc.mask_pan(raw_pan)
            except ValueError:
                pan_masked = "XXXX"

        profiles.append(MSMEResponse(
            id=p["id"],
            owner_user_id=p["owner_user_id"],
            business_name=p["business_name"],
            gstin=p.get("gstin"),
            pan_masked=pan_masked,
            business_type=p["business_type"],
            created_at=p["created_at"],
            is_active=p["is_active"],
            is_shared=p.get("is_shared", False),
        ))

    return MSMEListResponse(profiles=profiles, total=len(profiles))

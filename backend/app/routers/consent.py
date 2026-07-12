"""
Consent router — /api/v1/consent
Manage data source consent records for MSME profiles.
"""

from fastapi import APIRouter, HTTPException, Depends, Request, status
from app.schemas.consent import (
    ConsentGrantRequest, ConsentResponse, ConsentListResponse,
)
from app.services.auth_service import get_current_user
from app.services.audit_service import log_action, get_client_ip
from app.models.audit import AuditAction
from app.models.consent import ConsentStatus
from app.database import get_db
from datetime import datetime, timedelta, timezone
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/consent", tags=["Consent Management"])


@router.post("/", response_model=list[ConsentResponse], status_code=status.HTTP_201_CREATED)
async def grant_consent(
    request: Request,
    body: ConsentGrantRequest,
    current_user: dict = Depends(get_current_user),
):
    """Grant consent for data sources. Creates one record per data source."""
    db = get_db()

    # Verify MSME ownership
    msme = db.table("msme_profiles").select("owner_user_id").eq("id", body.msme_id).execute()
    if not msme.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MSME profile not found")
    if msme.data[0]["owner_user_id"] != current_user["user_id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    now = datetime.now(timezone.utc)
    expires = now + timedelta(days=365)

    consents = []
    for source in body.data_sources:
        # Revoke any existing active consent for same source
        db.table("consent_records").update({
            "status": ConsentStatus.REVOKED.value,
        }).eq("msme_id", body.msme_id).eq(
            "data_source", source.value
        ).eq("status", ConsentStatus.ACTIVE.value).execute()

        # Insert new consent
        result = db.table("consent_records").insert({
            "msme_id": body.msme_id,
            "data_source": source.value,
            "consent_given_at": now.isoformat(),
            "consent_expires_at": expires.isoformat(),
            "purpose": body.purpose,
            "status": ConsentStatus.ACTIVE.value,
        }).execute()

        consent = result.data[0]
        consents.append(ConsentResponse(
            id=consent["id"],
            msme_id=consent["msme_id"],
            data_source=consent["data_source"],
            consent_given_at=consent["consent_given_at"],
            consent_expires_at=consent["consent_expires_at"],
            purpose=consent["purpose"],
            status=consent["status"],
        ))

    # Audit log
    await log_action(
        actor_id=current_user["user_id"],
        action=AuditAction.CONSENT_GIVEN,
        resource_id=body.msme_id,
        ip_address=get_client_ip(request),
        metadata={"data_sources": [s.value for s in body.data_sources]},
    )

    return consents


@router.get("/{msme_id}", response_model=ConsentListResponse)
async def list_consents(
    msme_id: str,
    current_user: dict = Depends(get_current_user),
):
    """List all active consent records for an MSME."""
    db = get_db()

    # Verify MSME ownership
    msme = db.table("msme_profiles").select("owner_user_id").eq("id", msme_id).execute()
    if not msme.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MSME profile not found")
    if msme.data[0]["owner_user_id"] != current_user["user_id"] and current_user["role"] != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    result = db.table("consent_records").select("*").eq(
        "msme_id", msme_id
    ).eq("status", ConsentStatus.ACTIVE.value).execute()

    consents = [
        ConsentResponse(
            id=c["id"],
            msme_id=c["msme_id"],
            data_source=c["data_source"],
            consent_given_at=c["consent_given_at"],
            consent_expires_at=c["consent_expires_at"],
            purpose=c["purpose"],
            status=c["status"],
        )
        for c in result.data
    ]

    return ConsentListResponse(consents=consents, total=len(consents))


@router.put("/{consent_id}/revoke", response_model=ConsentResponse)
async def revoke_consent(
    consent_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Revoke a specific consent record (soft revocation)."""
    db = get_db()

    # Get consent
    result = db.table("consent_records").select("*").eq("id", consent_id).execute()
    if not result.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Consent record not found")

    consent = result.data[0]

    # Verify MSME ownership
    msme = db.table("msme_profiles").select("owner_user_id").eq("id", consent["msme_id"]).execute()
    if msme.data[0]["owner_user_id"] != current_user["user_id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    # Revoke
    db.table("consent_records").update({
        "status": ConsentStatus.REVOKED.value,
    }).eq("id", consent_id).execute()

    consent["status"] = ConsentStatus.REVOKED.value

    return ConsentResponse(
        id=consent["id"],
        msme_id=consent["msme_id"],
        data_source=consent["data_source"],
        consent_given_at=consent["consent_given_at"],
        consent_expires_at=consent["consent_expires_at"],
        purpose=consent["purpose"],
        status=consent["status"],
    )

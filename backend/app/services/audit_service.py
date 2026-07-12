"""
Audit logging service.
Every sensitive action is logged to the audit_logs table.
"""

from app.database import get_db
from app.models.audit import AuditAction
from typing import Optional, Any
import logging

logger = logging.getLogger(__name__)


async def log_action(
    actor_id: Optional[str],
    action: AuditAction,
    resource_id: Optional[str] = None,
    ip_address: Optional[str] = None,
    metadata: Optional[dict[str, Any]] = None,
) -> None:
    """
    Write an audit log entry to the audit_logs table.

    Args:
        actor_id: UUID of the user performing the action
        action: The action type (LOGIN, REGISTER, etc.)
        resource_id: UUID of the affected resource
        ip_address: Client IP address
        metadata: Additional context as JSON
    """
    try:
        db = get_db()
        db.table("audit_logs").insert({
            "actor_id": actor_id,
            "action": action.value,
            "resource_id": resource_id,
            "ip_address": ip_address,
            "metadata": metadata or {},
        }).execute()
        logger.info(f"Audit: {action.value} by {actor_id or 'anonymous'} on {resource_id or 'N/A'}")
    except Exception as e:
        # Audit logging should never break the main flow
        logger.error(f"Failed to write audit log: {e}")


def get_client_ip(request) -> str:
    """Extract client IP address from request, handling proxies."""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"

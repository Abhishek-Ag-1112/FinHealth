"""
Webhook signature verification helper (HMAC-SHA256).
"""

import hmac
import hashlib


def verify_webhook_signature(
    payload: bytes,
    signature: str,
    secret: str,
) -> bool:
    """
    Verify an incoming webhook's HMAC-SHA256 signature.

    Args:
        payload: Raw request body bytes
        signature: The signature header value (hex-encoded)
        secret: The shared webhook secret

    Returns:
        True if the signature is valid, False otherwise.
    """
    expected = hmac.new(
        key=secret.encode(),
        msg=payload,
        digestmod=hashlib.sha256,
    ).hexdigest()

    return hmac.compare_digest(expected, signature)

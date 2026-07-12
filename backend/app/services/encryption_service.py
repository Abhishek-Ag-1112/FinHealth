"""
Encryption service using Fernet symmetric encryption.
Used to encrypt sensitive data (PAN, Aadhaar) before storage.
"""

from cryptography.fernet import Fernet, InvalidToken
from app.config import get_settings
import logging

logger = logging.getLogger(__name__)


class EncryptionService:
    """Fernet-based encryption for PII fields."""

    def __init__(self):
        settings = get_settings()
        self._fernet = Fernet(settings.ENCRYPTION_KEY.encode())

    def encrypt(self, plaintext: str) -> str:
        """Encrypt a plaintext string. Returns base64-encoded ciphertext."""
        if not plaintext:
            return ""
        return self._fernet.encrypt(plaintext.encode()).decode()

    def decrypt(self, ciphertext: str) -> str:
        """Decrypt a ciphertext string. Returns plaintext."""
        if not ciphertext:
            return ""
        try:
            return self._fernet.decrypt(ciphertext.encode()).decode()
        except InvalidToken:
            logger.error("Failed to decrypt data — invalid token or corrupted ciphertext")
            raise ValueError("Decryption failed")

    @staticmethod
    def mask_pan(pan: str) -> str:
        """Mask PAN for display: ABCDE1234F → XXXXX1234X"""
        if not pan or len(pan) < 4:
            return "XXXX"
        return "X" * (len(pan) - 4) + pan[-4:]

    @staticmethod
    def mask_aadhaar(aadhaar: str) -> str:
        """Mask Aadhaar for display: 123456789012 → XXXXXXXX9012"""
        if not aadhaar or len(aadhaar) < 4:
            return "XXXX"
        return "X" * (len(aadhaar) - 4) + aadhaar[-4:]


# Singleton instance
_encryption_service: EncryptionService | None = None


def get_encryption_service() -> EncryptionService:
    """Get or create the singleton encryption service."""
    global _encryption_service
    if _encryption_service is None:
        _encryption_service = EncryptionService()
    return _encryption_service

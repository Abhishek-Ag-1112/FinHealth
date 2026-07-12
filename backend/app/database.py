"""
Supabase client initialization.
"""

from supabase import create_client, Client
from app.config import get_settings


def get_supabase_client() -> Client:
    """Create and return a Supabase client using service role key for backend operations."""
    settings = get_settings()
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)


# Module-level client for convenience (lazy-initialized via get_supabase_client)
_client: Client | None = None


def get_db() -> Client:
    """Get or create the singleton Supabase client."""
    global _client
    if _client is None:
        _client = get_supabase_client()
    return _client

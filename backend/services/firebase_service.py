"""
Firebase Admin Integration Helper
Supports initialization via either:
- `FIREBASE_SERVICE_ACCOUNT_JSON` (encrypted env var for Vercel/cloud)
- `FIREBASE_SERVICE_ACCOUNT_PATH` (local file path)
"""
import json
from pathlib import Path
from typing import Optional

from config import FIREBASE_SERVICE_ACCOUNT_JSON, FIREBASE_SERVICE_ACCOUNT_PATH

_firebase_app = None
_firebase_available = False

try:
    import firebase_admin
    from firebase_admin import credentials

    cred = None
    if FIREBASE_SERVICE_ACCOUNT_JSON:
        cred = credentials.Certificate(json.loads(FIREBASE_SERVICE_ACCOUNT_JSON))
    elif FIREBASE_SERVICE_ACCOUNT_PATH and Path(FIREBASE_SERVICE_ACCOUNT_PATH).exists():
        cred = credentials.Certificate(FIREBASE_SERVICE_ACCOUNT_PATH)

    if cred is not None:
        if not firebase_admin._apps:
            _firebase_app = firebase_admin.initialize_app(cred)
        else:
            _firebase_app = firebase_admin.get_app()
        _firebase_available = True
except Exception:
    _firebase_available = False


def is_firebase_admin_ready() -> bool:
    return _firebase_available


def verify_firebase_id_token(id_token: str) -> Optional[dict]:
    """Verify a Firebase Client ID token on the backend and return decoded claims."""
    if not _firebase_available:
        return None
    try:
        from firebase_admin import auth as fb_auth
        return fb_auth.verify_id_token(id_token)
    except Exception:
        return None

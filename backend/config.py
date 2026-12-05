"""
Community Hero - Backend Configuration
Loads environment variables safely from `.env` (local) or platform env vars (Vercel).
"""
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent
FRONTEND_DIR = ROOT_DIR / "frontend"
IS_VERCEL = bool(os.getenv("VERCEL"))

if IS_VERCEL:
    UPLOAD_DIR = Path("/tmp/community_hero_uploads")
    DB_PATH = Path("/tmp/community_hero_local.db")
else:
    UPLOAD_DIR = BASE_DIR / "uploads"
    DB_PATH = BASE_DIR / "local_store.db"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Load .env from project root and/or backend/.env if present (local dev)
load_dotenv(ROOT_DIR / ".env")
load_dotenv(BASE_DIR / ".env", override=True)

HOST = os.getenv("HOST", "127.0.0.1")
PORT = int(os.getenv("PORT", "8000"))
APP_SECRET_KEY = os.getenv("APP_SECRET_KEY", "dev-community-hero-local-secret-change-in-prod")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()

FIREBASE_SERVICE_ACCOUNT_PATH = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "").strip()
FIREBASE_SERVICE_ACCOUNT_JSON = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()

WHATSAPP_ACCESS_TOKEN = os.getenv("WHATSAPP_ACCESS_TOKEN", "").strip()
WHATSAPP_PHONE_NUMBER_ID = os.getenv("WHATSAPP_PHONE_NUMBER_ID", "").strip()
WHATSAPP_VERIFY_TOKEN = os.getenv("WHATSAPP_VERIFY_TOKEN", "community_hero_verify_token").strip()
N8N_SUPPORT_WEBHOOK_URL = os.getenv("N8N_SUPPORT_WEBHOOK_URL", "").strip()


def get_integration_status() -> dict:
    """Return non-secret status of external integrations for diagnostics and UI banners."""
    firebase_admin_ready = bool(
        FIREBASE_SERVICE_ACCOUNT_JSON
        or (FIREBASE_SERVICE_ACCOUNT_PATH and Path(FIREBASE_SERVICE_ACCOUNT_PATH).exists())
    )
    return {
        "gemini": {
            "configured": bool(GEMINI_API_KEY),
            "model": GEMINI_MODEL,
            "missing": [] if GEMINI_API_KEY else ["GEMINI_API_KEY"],
        },
        "firebaseAdmin": {
            "configured": firebase_admin_ready,
            "missing": [] if firebase_admin_ready else ["FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON"],
        },
        "whatsapp": {
            "configured": bool(WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID),
            "missing": [
                k
                for k, v in [
                    ("WHATSAPP_ACCESS_TOKEN", WHATSAPP_ACCESS_TOKEN),
                    ("WHATSAPP_PHONE_NUMBER_ID", WHATSAPP_PHONE_NUMBER_ID),
                ]
                if not v
            ],
        },
        "n8nSupportChat": {
            "configured": bool(N8N_SUPPORT_WEBHOOK_URL),
            "missing": [] if N8N_SUPPORT_WEBHOOK_URL else ["N8N_SUPPORT_WEBHOOK_URL"],
        },
    }

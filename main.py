"""
Vercel Serverless Entrypoint for Community Hero (FastAPI)
Adds `backend/` to sys.path and exports the FastAPI `app` instance.
"""
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import app  # noqa: E402, F401

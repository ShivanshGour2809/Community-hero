"""
Community Hero — n8n Help & Support Chat Workflow Integration
Forwards support chat queries to the configured n8n Chat Trigger / Webhook
(https://communityhero.app.n8n.cloud) and parses structured chat replies,
falling back cleanly to Gemini Flash civic help when an n8n workflow returns
only a notification receipt (e.g., Gmail send confirmation).
"""
from datetime import datetime, timezone
from typing import Optional
import httpx

from config import N8N_SUPPORT_WEBHOOK_URL
from services import gemini_service


def _extract_n8n_reply(data) -> Optional[str]:
    if isinstance(data, str):
        clean = data.strip()
        return clean or None
    if isinstance(data, list) and data:
        for item in data:
            found = _extract_n8n_reply(item)
            if found:
                return found
        return None
    if isinstance(data, dict):
        for key in ("output", "reply", "answer", "response", "text", "message"):
            val = data.get(key)
            if isinstance(val, str) and val.strip():
                return val.strip()
        nested = data.get("json") or data.get("data")
        if nested is not None:
            return _extract_n8n_reply(nested)
    return None


async def handle_support_chat(
    message: str,
    session_id: str = "web-support",
    language: str = "en",
) -> dict:
    clean_message = (message or "").strip()
    n8n_triggered = False
    n8n_receipt_id: Optional[str] = None
    n8n_reply: Optional[str] = None
    n8n_error: Optional[str] = None

    if N8N_SUPPORT_WEBHOOK_URL:
        payload = {
            "action": "sendMessage",
            "sessionId": session_id or "web-support",
            "chatInput": clean_message,
            "language": language or "en",
            "source": "community-hero-support-widget",
        }
        try:
            async with httpx.AsyncClient(timeout=45.0) as client:
                resp = await client.post(
                    N8N_SUPPORT_WEBHOOK_URL,
                    json=payload,
                    headers={"Content-Type": "application/json", "Accept": "application/json"},
                )
                if 200 <= resp.status_code < 300:
                    n8n_triggered = True
                    try:
                        parsed = resp.json()
                    except Exception:
                        parsed = resp.text
                    if isinstance(parsed, dict) and parsed.get("id"):
                        n8n_receipt_id = str(parsed.get("id"))
                    n8n_reply = _extract_n8n_reply(parsed)
                else:
                    n8n_error = f"http_{resp.status_code}"
        except httpx.TimeoutException:
            n8n_triggered = False
            n8n_error = "timeout"
        except Exception as exc:
            n8n_triggered = False
            n8n_error = type(exc).__name__

    if n8n_reply:
        return {
            "reply": n8n_reply,
            "source": "n8n-workflow",
            "n8nTriggered": True,
            "n8nReceiptId": n8n_receipt_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

    # n8n executed (e.g., returned Gmail delivery confirmation) or was unavailable;
    # provide an accurate multilingual Community Hero Help & Support answer via Gemini/FAQ.
    ai_res = await gemini_service.answer_support_chat(clean_message, language=language)
    result = {
        "reply": ai_res["reply"],
        "source": f"n8n+{ai_res['source']}" if n8n_triggered else ai_res["source"],
        "n8nTriggered": n8n_triggered,
        "n8nReceiptId": n8n_receipt_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    if n8n_error:
        result["n8nError"] = n8n_error
    return result

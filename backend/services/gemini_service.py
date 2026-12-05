"""
Google Gemini Flash AI Service
Handles:
1. Multimodal Civic Complaint Analysis (Image + Text -> Category, Severity, Explanation)
2. AI-Assisted Repair Verification (Before + After Images -> Verification Status)

IMPORTANT:
- API keys are kept strictly on the server side (`GEMINI_API_KEY` in `.env`).
- AI output is ALWAYS advisory/preliminary; final municipal decisions rest with authorities.
"""
import base64
import json
from typing import Optional
import httpx

from config import GEMINI_API_KEY, GEMINI_MODEL

ALLOWED_CATEGORIES = ["Roads", "Garbage", "Streetlights", "Water", "Drainage", "Other"]
ALLOWED_SEVERITIES = ["Low", "Medium", "High", "Critical"]
VERIFICATION_RESULTS = [
    "Likely Resolved",
    "Partially Resolved",
    "Not Resolved",
    "Needs Manual Review",
]


def _heuristic_complaint_analysis(description: str, category_hint: Optional[str] = None) -> dict:
    """
    Transparent fallback when GEMINI_API_KEY is missing or the API call fails.
    Clearly marks `aiSource` so the UI never pretends Gemini executed.
    """
    text = (description or "").lower()

    category_keywords = {
        "Roads": ["pothole", "road", "asphalt", "crack", "pavement", "highway", "bridge", "footpath", "manhole"],
        "Garbage": ["garbage", "trash", "waste", "dump", "litter", "bin", "smell", "rubbish", "plastic"],
        "Streetlights": ["streetlight", "lamp", "dark", "bulb", "light", "pole", "electric", "spark"],
        "Water": ["water", "pipe", "leak", "burst", "tap", "supply", "contamination", "drinking"],
        "Drainage": ["drain", "sewer", "gutter", "flood", "waterlogging", "clog", "overflow", "stagnant"],
    }

    suggested_category = category_hint if category_hint in ALLOWED_CATEGORIES else "Other"
    if suggested_category == "Other" or not category_hint:
        best_score = 0
        for cat, words in category_keywords.items():
            score = sum(1 for w in words if w in text)
            if score > best_score:
                best_score = score
                suggested_category = cat

    critical_words = ["accident", "danger", "live wire", "collapse", "flooding", "hospital", "school", "burst", "open manhole", "emergency", "spark"]
    high_words = ["deep", "overflow", "broken", "blocked", "huge", "major", "days", "dark", "leakage", "no water"]
    medium_words = ["damaged", "crack", "litter", "flickering", "slow", "puddle"]

    if any(w in text for w in critical_words):
        severity = "Critical"
        priority = "Immediate (Within 12 Hours)"
    elif any(w in text for w in high_words):
        severity = "High"
        priority = "High Priority (Within 24-48 Hours)"
    elif any(w in text for w in medium_words):
        severity = "Medium"
        priority = "Standard Queue (Within 3-5 Days)"
    else:
        severity = "Low"
        priority = "Routine Inspection (Within 7 Days)"

    return {
        "detectedProblem": f"Potential {suggested_category.lower()} infrastructure issue reported by citizen",
        "suggestedCategory": suggested_category,
        "severity": severity,
        "shortExplanation": (
            f"Preliminary keyword triage classified this under {suggested_category} with {severity} severity. "
            "Configure GEMINI_API_KEY in .env for live multimodal image + text analysis."
        ),
        "recommendedPriority": priority,
        "aiSource": "unconfigured-heuristic-fallback" if not GEMINI_API_KEY else "fallback-after-api-error",
        "isPreliminarySuggestion": True,
        "disclaimer": "AI analysis is a preliminary suggestion only, not a final municipal decision.",
    }


async def analyze_complaint_with_gemini(
    description: str,
    category_hint: Optional[str] = None,
    image_bytes: Optional[bytes] = None,
    mime_type: str = "image/jpeg",
) -> dict:
    """Analyze civic complaint image and description using Google Gemini Flash API."""
    if not GEMINI_API_KEY:
        result = _heuristic_complaint_analysis(description, category_hint)
        result["warning"] = "GEMINI_API_KEY is not configured. Using transparent local keyword triage."
        return result

    prompt = (
        "You are an AI Civic Triage Assistant for a municipal governance platform called Community Hero.\n"
        "Analyze the citizen's complaint description and attached photograph (if provided).\n"
        f"Citizen description: {description}\n"
        f"Optional category hint from citizen: {category_hint or 'None provided'}\n\n"
        "Classify into one of these exact categories: Roads, Garbage, Streetlights, Water, Drainage, Other.\n"
        "Assign severity from: Low, Medium, High, Critical.\n"
        "Return strict JSON matching the schema. Remember your output is only an advisory suggestion for municipal review."
    )

    parts = [{"text": prompt}]
    if image_bytes:
        parts.append({
            "inline_data": {
                "mime_type": mime_type or "image/jpeg",
                "data": base64.b64encode(image_bytes).decode("utf-8"),
            }
        })

    payload = {
        "contents": [{"parts": parts}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
            "responseSchema": {
                "type": "OBJECT",
                "properties": {
                    "detectedProblem": {"type": "STRING"},
                    "suggestedCategory": {"type": "STRING", "enum": ALLOWED_CATEGORIES},
                    "severity": {"type": "STRING", "enum": ALLOWED_SEVERITIES},
                    "shortExplanation": {"type": "STRING"},
                    "recommendedPriority": {"type": "STRING"},
                },
                "required": [
                    "detectedProblem",
                    "suggestedCategory",
                    "severity",
                    "shortExplanation",
                    "recommendedPriority",
                ],
            },
        },
    }

    candidate_models = []
    for m in (GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-3.5-flash"):
        if m and m not in candidate_models:
            candidate_models.append(m)

    headers = {"x-goog-api-key": GEMINI_API_KEY, "Content-Type": "application/json"}
    last_exc = None
    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            data = None
            used_model = GEMINI_MODEL
            for model_name in candidate_models:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
                try:
                    resp = await client.post(url, headers=headers, json=payload)
                    if resp.status_code in (404, 429, 503):
                        last_exc = f"HTTP {resp.status_code}"
                        continue
                    resp.raise_for_status()
                    data = resp.json()
                    used_model = model_name
                    break
                except Exception as inner_exc:
                    last_exc = type(inner_exc).__name__
                    continue
            if data is None:
                raise RuntimeError(last_exc or "GeminiRequestFailed")

        raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
        parsed = json.loads(raw_text)
        if parsed.get("suggestedCategory") not in ALLOWED_CATEGORIES:
            parsed["suggestedCategory"] = "Other"
        if parsed.get("severity") not in ALLOWED_SEVERITIES:
            parsed["severity"] = "Medium"

        parsed["aiSource"] = f"gemini-flash ({used_model})"
        parsed["isPreliminarySuggestion"] = True
        parsed["disclaimer"] = "AI analysis is a preliminary suggestion only, not a final municipal decision."
        return parsed
    except Exception as exc:
        fallback = _heuristic_complaint_analysis(description, category_hint)
        fallback["warning"] = f"Gemini API unavailable ({type(exc).__name__}); returned fallback triage."
        return fallback


async def verify_repair_with_gemini(
    description: str,
    before_bytes: Optional[bytes],
    before_mime: str,
    after_bytes: bytes,
    after_mime: str,
) -> dict:
    """
    Compare before-repair and after-repair images using Gemini Flash API.
    Never automatically resolves a ticket; returns advisory status for authority approval.
    """
    if not GEMINI_API_KEY:
        return {
            "verificationResult": "Needs Manual Review",
            "confidence": 0.0,
            "observations": (
                "GEMINI_API_KEY is not configured on the backend. Automated visual comparison skipped; "
                "municipal authority must manually inspect the before and after photographs."
            ),
            "recommendation": "Manual inspection required by municipal supervisor before marking Resolved.",
            "aiSource": "unconfigured-placeholder",
            "autoResolveAllowed": False,
            "warning": "Configure GEMINI_API_KEY in .env to enable Gemini Flash multimodal repair verification.",
        }

    prompt = (
        "You are an AI Municipal Quality Auditor for Community Hero.\n"
        "Compare the BEFORE-REPAIR photograph and AFTER-REPAIR photograph for this civic complaint.\n"
        f"Original complaint description: {description}\n\n"
        "Classify the repair outcome strictly as one of:\n"
        "- Likely Resolved\n"
        "- Partially Resolved\n"
        "- Not Resolved\n"
        "- Needs Manual Review\n"
        "Provide concise factual observations comparing both images and a recommendation for the municipal officer."
    )

    parts = [{"text": prompt}]
    if before_bytes:
        parts.append({"text": "Image 1 (BEFORE repair):"})
        parts.append({
            "inline_data": {
                "mime_type": before_mime or "image/jpeg",
                "data": base64.b64encode(before_bytes).decode("utf-8"),
            }
        })
    parts.append({"text": "Image 2 (AFTER repair):"})
    parts.append({
        "inline_data": {
            "mime_type": after_mime or "image/jpeg",
            "data": base64.b64encode(after_bytes).decode("utf-8"),
        }
    })

    payload = {
        "contents": [{"parts": parts}],
        "generationConfig": {
            "temperature": 0.15,
            "responseMimeType": "application/json",
            "responseSchema": {
                "type": "OBJECT",
                "properties": {
                    "verificationResult": {"type": "STRING", "enum": VERIFICATION_RESULTS},
                    "confidence": {"type": "NUMBER"},
                    "observations": {"type": "STRING"},
                    "recommendation": {"type": "STRING"},
                },
                "required": ["verificationResult", "confidence", "observations", "recommendation"],
            },
        },
    }

    candidate_models = []
    for m in (GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-3.5-flash"):
        if m and m not in candidate_models:
            candidate_models.append(m)

    headers = {"x-goog-api-key": GEMINI_API_KEY, "Content-Type": "application/json"}
    last_exc = None
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            data = None
            used_model = GEMINI_MODEL
            for model_name in candidate_models:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
                try:
                    resp = await client.post(url, headers=headers, json=payload)
                    if resp.status_code in (404, 429, 503):
                        last_exc = f"HTTP {resp.status_code}"
                        continue
                    resp.raise_for_status()
                    data = resp.json()
                    used_model = model_name
                    break
                except Exception as inner_exc:
                    last_exc = type(inner_exc).__name__
                    continue
            if data is None:
                raise RuntimeError(last_exc or "GeminiRequestFailed")

        raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
        parsed = json.loads(raw_text)
        if parsed.get("verificationResult") not in VERIFICATION_RESULTS:
            parsed["verificationResult"] = "Needs Manual Review"
        parsed["aiSource"] = f"gemini-flash ({used_model})"
        parsed["autoResolveAllowed"] = False
        return parsed
    except Exception as exc:
        return {
            "verificationResult": "Needs Manual Review",
            "confidence": 0.0,
            "observations": f"Gemini verification request failed ({type(exc).__name__}). Manual review required.",
            "recommendation": "Inspect before/after photos manually before updating complaint status.",
            "aiSource": "fallback-after-api-error",
            "autoResolveAllowed": False,
        }


def _heuristic_support_reply(message: str, language: str = "en") -> str:
    low = (message or "").lower()
    if any(w in low for w in ["track", "status", "id", "ticket"]):
        return (
            "Open 'Track Ticket' and enter your Complaint ID (for example CH-2026-DEMO01) "
            "to inspect real-time status history, GPS location, and before/after repair proof."
        )
    if any(w in low for w in ["report", "complaint", "pothole", "garbage", "streetlight", "water", "drain"]):
        return (
            "Tap 'Report a Problem' in the top bar, sign in with your Citizen account, attach a photo, "
            "pin the GPS location on the map, and submit. Municipal officers review and assign a field engineer."
        )
    if any(w in low for w in ["rti", "overdue", "sla", "delay"]):
        return (
            "If your complaint crosses its SLA deadline, open your Citizen Dashboard and click "
            "'Draft RTI Escalation' to generate an editable RTI Act, 2005 draft for manual submission."
        )
    if any(w in low for w in ["contact", "phone", "email", "office", "founder", "shivansh"]):
        return (
            "Official Help Desk — Founder: Shivansh Gour | Address: Pardesipura, Indore | "
            "Phone: 9098495584 | Email: shivanshgour1999@gmail.com."
        )
    return (
        "Welcome to Community Hero Help & Support! I can help you report a civic issue, track a Complaint ID, "
        "understand AI triage & duplicate clustering, or contact our team (9098495584 / shivanshgour1999@gmail.com)."
    )


async def answer_support_chat(message: str, language: str = "en") -> dict:
    """Answer Community Hero Help & Support questions cleanly in the user's selected language."""
    if not GEMINI_API_KEY:
        return {"reply": _heuristic_support_reply(message, language), "source": "support-faq-fallback"}

    lang_names = {
        "en": "English",
        "hi": "Hindi (Devanagari)",
        "hinglish": "Hinglish",
        "mr": "Marathi (Devanagari)",
        "gu": "Gujarati",
    }
    target_lang = lang_names.get(language, "English")
    system_context = (
        "You are the official Community Hero Help & Support Assistant.\n"
        "Answer briefly (2-4 sentences), clearly, and accurately in " + target_lang + ".\n"
        "Verified platform facts:\n"
        "- Citizens sign in, tap 'Report a Problem', attach a photo & GPS pin, and submit civic issues.\n"
        "- Gemini AI suggests category/severity and audits repair photos, while human municipal officers make final approvals.\n"
        "- Anyone can track tickets at /track using a Complaint ID.\n"
        "- Overdue SLA complaints allow Citizens to generate an editable RTI Act 2005 draft (never auto-filed).\n"
        "- Official Desk: Founder Shivansh Gour | Pardesipura, Indore | Phone: 9098495584 | Email: shivanshgour1999@gmail.com.\n"
        f"User question: {message}"
    )

    payload = {
        "contents": [{"parts": [{"text": system_context}]}],
        "generationConfig": {"temperature": 0.25, "maxOutputTokens": 240},
    }
    candidate_models = []
    for m in (GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-3.5-flash"):
        if m and m not in candidate_models:
            candidate_models.append(m)

    headers = {"x-goog-api-key": GEMINI_API_KEY, "Content-Type": "application/json"}
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            for model_name in candidate_models:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
                resp = await client.post(url, headers=headers, json=payload)
                if resp.status_code in (404, 429, 503):
                    continue
                resp.raise_for_status()
                data = resp.json()
                text = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                    .strip()
                )
                if text:
                    return {"reply": text, "source": f"gemini ({model_name})"}
    except Exception:
        pass
    return {"reply": _heuristic_support_reply(message, language), "source": "support-faq-fallback"}

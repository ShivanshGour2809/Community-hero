"""
Community Hero – Hyperlocal Problem Solver API Server (FastAPI)
Serves:
- Static frontend pages (`frontend/`)
- Uploaded evidence images (`backend/uploads/`)
- Secure REST APIs for Auth, Complaints, Gemini Flash AI, Scikit-Learn Duplicate Detection,
  Municipal Authority Management, AI Repair Verification, SLA/RTI Escalation, and WhatsApp Webhook.
"""
import base64
import io
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import List, Optional

import httpx
from PIL import Image, UnidentifiedImageError

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from config import FRONTEND_DIR, HOST, IS_VERCEL, PORT, UPLOAD_DIR, get_integration_status
from services import duplicate_detector, firebase_service, firestore_db, gemini_service, local_db, n8n_chat_service, sla_rti_service, whatsapp_service

app = FastAPI(
    title="Community Hero Civic Platform API",
    version="1.0.0",
    description="AI-Powered Hyperlocal Civic Complaint Management, Duplicate Detection, Repair Verification & SLA/RTI Backend",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize local SQLite database mirror and select Cloud Firestore when Firebase Admin is active
local_db.init_db()
db = local_db
if firebase_service.is_firebase_admin_ready():
    try:
        firestore_db.init_db()
        db = firestore_db
    except Exception:
        db = local_db

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
VALID_STATUSES = ["Submitted", "Under Review", "Assigned", "In Progress", "Resolved", "Rejected"]
VALID_CATEGORIES = ["Roads", "Garbage", "Streetlights", "Water", "Drainage", "Other"]
VALID_SEVERITIES = ["Low", "Medium", "High", "Critical"]


def validate_image_bytes(content: bytes) -> str:
    """Verify actual image header/structure via Pillow to block spoofed MIME uploads."""
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image exceeds 5 MB limit.")
    if len(content) < 64:
        raise HTTPException(status_code=400, detail="Uploaded file appears empty or invalid.")
    try:
        with Image.open(io.BytesIO(content)) as img:
            img.verify()
            fmt = (img.format or "").upper()
    except (UnidentifiedImageError, Exception):
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid JPEG, PNG, or WebP image.")
    if fmt not in ("JPEG", "PNG", "WEBP"):
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, or WebP images are allowed.")
    return ".jpg" if fmt == "JPEG" else (".png" if fmt == "PNG" else ".webp")


def compress_to_data_url(content: bytes, max_dim: int = 900) -> str:
    """Compress validated image into a compact JPEG data URL for stateless serverless persistence."""
    with Image.open(io.BytesIO(content)) as img:
        rgb = img.convert("RGB")
        rgb.thumbnail((max_dim, max_dim))
        buf = io.BytesIO()
        rgb.save(buf, format="JPEG", quality=78, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


# ---------------- Auth Dependencies ----------------

def get_current_user(authorization: Optional[str] = Header(None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required.")
    token = authorization.split(" ", 1)[1].strip()

    # 1. Try local signed token
    decoded = db.decode_access_token(token)
    if decoded:
        user = db.get_user_by_id(decoded["userId"]) or local_db.get_user_by_id(decoded["userId"])
        if user:
            return user

    # 2. Try Firebase ID token if Firebase Admin is configured
    fb_claims = firebase_service.verify_firebase_id_token(token)
    if fb_claims:
        uid = fb_claims["uid"]
        stored_user = db.get_user_by_id(uid)
        if stored_user:
            return stored_user
        return {
            "userId": uid,
            "email": fb_claims.get("email", ""),
            "name": fb_claims.get("name", fb_claims.get("email", "Citizen")),
            "role": fb_claims.get("role", "citizen"),
        }

    raise HTTPException(status_code=401, detail="Invalid or expired session token.")


def require_authority(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") not in ("authority", "admin"):
        raise HTTPException(status_code=403, detail="Municipal authority access required.")
    return user


def require_authority_or_worker(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") not in ("authority", "admin", "worker"):
        raise HTTPException(status_code=403, detail="Authority or assigned field worker access required.")
    return user


# ---------------- Request Models ----------------

class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: str = Field(..., min_length=5, max_length=120)
    mobile: str = Field(..., min_length=8, max_length=20)
    password: str = Field(..., min_length=6, max_length=100)


class LoginRequest(BaseModel):
    email: str
    password: str


class DuplicateCheckRequest(BaseModel):
    description: str
    latitude: float
    longitude: float
    category: Optional[str] = None
    existingComplaints: Optional[List[dict]] = None


class ComplaintCreateRequest(BaseModel):
    description: str = Field(..., min_length=10, max_length=2000)
    category: Optional[str] = None
    latitude: float
    longitude: float
    address: Optional[str] = ""
    imageUrl: Optional[str] = None
    aiAnalysis: Optional[dict] = None


class AuthorityUpdateRequest(BaseModel):
    status: Optional[str] = None
    category: Optional[str] = None
    severity: Optional[str] = None
    assignedWorkerId: Optional[str] = None
    deadline: Optional[str] = None
    note: Optional[str] = ""


class DuplicateReviewRequest(BaseModel):
    action: str  # "link" or "keep_separate"
    masterTicketId: Optional[str] = None


class RepairDecisionRequest(BaseModel):
    decision: str  # "Approved - Resolved" or "Rejected - Needs Rework"
    note: Optional[str] = ""


class ContactSubmissionRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: str = Field(..., min_length=5, max_length=120)
    subject: str = Field(..., min_length=3, max_length=150)
    message: str = Field(..., min_length=10, max_length=3000)
    category: Optional[str] = "contact"  # "contact" or "support"


class FeedbackRequest(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    category: str = Field(..., min_length=2, max_length=60)
    message: str = Field(..., min_length=5, max_length=2000)
    email: Optional[str] = None


class SupportChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1500)
    sessionId: Optional[str] = "web-support"
    language: Optional[str] = "en"


# ---------------- System & Health Endpoints ----------------

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "Community Hero API"}


@app.get("/api/config/status")
def config_status():
    return {
        "integrations": get_integration_status(),
        "persistenceMode": "firebase-firestore" if db is firestore_db else "local-sqlite-mirror",
    }


# ---------------- Authentication Endpoints ----------------

@app.post("/api/auth/register")
def register_citizen(req: RegisterRequest):
    if "@" not in req.email:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    try:
        # Public self-registration ALWAYS creates 'citizen' role (prevents privilege escalation)
        user = local_db.create_user(req.name, req.email, req.mobile, req.password, role="citizen")
        if db is firestore_db:
            from firebase_admin import firestore as fb_fs
            fs = fb_fs.client()
            fs.collection("users").document(user["userId"]).set(user)
            fs.collection("authCredentials").document(user["userId"]).set({
                "userId": user["userId"],
                "email": user["email"],
                "passwordHash": local_db.hash_password(req.password),
            })
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc))
    token = db.create_access_token(user)
    return {"user": user, "token": token}


@app.post("/api/auth/login")
def login(req: LoginRequest):
    user = None
    if hasattr(db, "authenticate_user"):
        user = db.authenticate_user(req.email, req.password)
    if not user:
        user = local_db.authenticate_user(req.email, req.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = db.create_access_token(user)
    return {"user": user, "token": token}


@app.get("/api/auth/me")
def me(user: dict = Depends(get_current_user)):
    return {"user": user}


@app.get("/api/auth/workers")
def get_workers(user: dict = Depends(require_authority)):
    return {"workers": db.list_users_by_role("worker")}


# ---------------- Secure Image Upload ----------------

@app.post("/api/upload")
async def upload_image(
    file: UploadFile = File(...),
    folder: str = Form("complaints"),
    user: dict = Depends(get_current_user),
):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, or WebP images are allowed.")
    content = await file.read()
    ext = validate_image_bytes(content)
    if IS_VERCEL:
        return {"imageUrl": compress_to_data_url(content), "sizeBytes": len(content)}
    safe_folder = "repairs" if folder == "repairs" else "complaints"
    target_dir = UPLOAD_DIR / safe_folder
    target_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{secrets.token_hex(10)}{ext}"
    file_path = target_dir / filename
    file_path.write_bytes(content)

    return {"imageUrl": f"/uploads/{safe_folder}/{filename}", "sizeBytes": len(content)}


# ---------------- AI Analysis & Duplicate Detection ----------------

@app.post("/api/ai/analyze-complaint")
async def api_analyze_complaint(
    description: str = Form(...),
    categoryHint: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    user: dict = Depends(get_current_user),
):
    if not description or len(description.strip()) < 5:
        raise HTTPException(status_code=400, detail="Description must be at least 5 characters for AI analysis.")

    img_bytes = None
    mime_type = "image/jpeg"
    if image is not None:
        if image.content_type not in ALLOWED_IMAGE_TYPES:
            raise HTTPException(status_code=400, detail="Unsupported image format for AI analysis.")
        img_bytes = await image.read()
        validate_image_bytes(img_bytes)
        mime_type = image.content_type

    analysis = await gemini_service.analyze_complaint_with_gemini(
        description=description.strip(),
        category_hint=categoryHint,
        image_bytes=img_bytes,
        mime_type=mime_type,
    )
    return {"analysis": analysis}


@app.post("/api/duplicates/check")
def api_check_duplicates(req: DuplicateCheckRequest, user: dict = Depends(get_current_user)):
    pool = req.existingComplaints if req.existingComplaints is not None else db.list_complaints()
    result = duplicate_detector.detect_duplicates(
        description=req.description,
        latitude=req.latitude,
        longitude=req.longitude,
        category=req.category,
        existing_complaints=pool,
    )
    return result


# ---------------- Public Statistics & Public Tracker (Sanitized, No PII) ----------------

def _sanitize_public_complaint(c: dict) -> dict:
    overdue = sla_rti_service.compute_overdue_info(c)
    master_id = c.get("masterTicketId") or c["complaintId"]
    return {
        "complaintId": c["complaintId"],
        "imageUrl": c.get("imageUrl"),
        "description": c["description"],
        "category": c["category"],
        "latitude": c["latitude"],
        "longitude": c["longitude"],
        "address": c.get("address", ""),
        "severity": c["severity"],
        "status": c["status"],
        "masterTicketId": c.get("masterTicketId"),
        "associatedReportCount": db.count_associated_reports(master_id),
        "deadline": c.get("deadline"),
        "isOverdue": overdue["isOverdue"],
        "overdueDays": overdue["overdueDays"],
        "createdAt": c["createdAt"],
        "updatedAt": c["updatedAt"],
    }


@app.get("/api/stats/public")
def public_stats():
    """Live database statistics for the landing page (never hardcoded)."""
    all_complaints = db.list_complaints()
    total = len(all_complaints)
    resolved = sum(1 for c in all_complaints if c["status"] == "Resolved")
    active = sum(1 for c in all_complaints if c["status"] not in ("Resolved", "Rejected"))
    # Approximate distinct hyperlocal micro-communities using ~1km coordinate grid cells
    communities = len({
        (round(float(c["latitude"]), 2), round(float(c["longitude"]), 2))
        for c in all_complaints
        if c.get("latitude") is not None and c.get("longitude") is not None
    })
    return {
        "totalComplaints": total,
        "resolvedIssues": resolved,
        "activeComplaints": active,
        "communitiesServed": communities,
    }


@app.get("/api/complaints/map")
def map_complaints(
    lat: Optional[float] = Query(None),
    lng: Optional[float] = Query(None),
    radiusMeters: float = Query(5000.0),
):
    """Return sanitized civic complaints for the interactive Leaflet map, optionally filtered by radius."""
    all_c = db.list_complaints()
    items = []
    for c in all_c:
        item = _sanitize_public_complaint(c)
        if lat is not None and lng is not None:
            dist = duplicate_detector.haversine_distance_meters(
                lat, lng, float(c["latitude"]), float(c["longitude"])
            )
            if dist > radiusMeters:
                continue
            item["distanceMeters"] = round(dist, 1)
        items.append(item)
    return {"complaints": items}


@app.get("/api/complaints/public/{complaint_id}")
def public_track_complaint(complaint_id: str):
    c = db.get_complaint(complaint_id.strip())
    if not c:
        raise HTTPException(status_code=404, detail=f"Complaint '{complaint_id}' not found.")
    history = db.get_status_history(c["complaintId"])
    evidences = db.list_repair_evidence(c["complaintId"])
    return {
        "complaint": _sanitize_public_complaint(c),
        "history": history,
        "repairEvidence": evidences,
    }


# ---------------- Citizen & Authority Complaint Endpoints ----------------

@app.post("/api/complaints")
async def submit_complaint(req: ComplaintCreateRequest, user: dict = Depends(get_current_user)):
    existing = db.list_complaints()

    # Run Gemini / fallback analysis if frontend hasn't already attached a fresh server analysis
    ai_analysis = req.aiAnalysis
    if not ai_analysis:
        ai_analysis = await gemini_service.analyze_complaint_with_gemini(
            description=req.description,
            category_hint=req.category,
        )

    final_category = req.category if req.category in VALID_CATEGORIES else ai_analysis.get("suggestedCategory", "Other")
    if final_category not in VALID_CATEGORIES:
        final_category = "Other"
    suggested_severity = ai_analysis.get("severity", "Medium")
    if suggested_severity not in VALID_SEVERITIES:
        suggested_severity = "Medium"

    # Run Scikit-Learn + Haversine duplicate detection
    dup_check = duplicate_detector.detect_duplicates(
        description=req.description,
        latitude=req.latitude,
        longitude=req.longitude,
        category=final_category,
        existing_complaints=existing,
    )

    master_ticket_id = dup_check["recommendedMasterTicketId"] if dup_check["isDuplicateDetected"] else None
    potential_dup = dup_check["potentialDuplicateOf"] if dup_check["needsAuthorityReview"] else None
    dup_status = (
        "linked_duplicate"
        if master_ticket_id
        else ("pending_review" if potential_dup else "unique")
    )

    complaint = db.create_complaint({
        "userId": user["userId"],
        "imageUrl": req.imageUrl,
        "description": req.description.strip(),
        "category": final_category,
        "latitude": req.latitude,
        "longitude": req.longitude,
        "address": (req.address or "").strip(),
        "severity": suggested_severity,
        "aiAnalysis": ai_analysis,
        "masterTicketId": master_ticket_id,
        "potentialDuplicateOf": potential_dup,
        "duplicateStatus": dup_status,
        "status": "Submitted",
        "assignedWorkerId": None,
        "deadline": None,
    })

    cid = complaint["complaintId"]
    db.add_status_history(
        complaint_id=cid,
        old_status=None,
        new_status="Submitted",
        updated_by=user["userId"],
        updated_by_role=user["role"],
        note="Complaint submitted by citizen.",
    )
    db.add_notification(
        user_id=user["userId"],
        complaint_id=cid,
        message=f"Complaint {cid} submitted successfully and queued for municipal review.",
    )

    associated_count = (
        db.count_associated_reports(master_ticket_id) if master_ticket_id else 1
    )

    return {
        "complaint": complaint,
        "duplicateReport": {
            "isDuplicateDetected": dup_check["isDuplicateDetected"],
            "needsAuthorityReview": dup_check["needsAuthorityReview"],
            "masterTicketId": master_ticket_id,
            "potentialDuplicateOf": potential_dup,
            "associatedReportCount": associated_count,
            "message": dup_check["message"],
            "candidates": dup_check["candidates"],
        },
    }


@app.get("/api/complaints")
def list_user_or_all_complaints(user: dict = Depends(get_current_user)):
    role = user.get("role")
    if role in ("authority", "admin"):
        complaints = db.list_complaints()
        # Run SLA overdue scan & notify supervisors idempotently
        authorities = [u["userId"] for u in db.list_users_by_role("authority")]
        existing_notifs = []
        for aid in authorities:
            existing_notifs.extend(db.list_notifications(aid))
        sla_rti_service.scan_and_notify_overdue(
            complaints, authorities, existing_notifs, db.add_notification
        )
    elif role == "worker":
        complaints = db.list_complaints(assigned_worker_id=user["userId"])
    else:
        complaints = db.list_complaints(user_id=user["userId"])

    workers_map = {w["userId"]: w["name"] for w in db.list_users_by_role("worker")}
    enriched = []
    for c in complaints:
        overdue = sla_rti_service.compute_overdue_info(c)
        c["isOverdue"] = overdue["isOverdue"]
        c["overdueDays"] = overdue["overdueDays"]
        c["overdueHours"] = overdue["overdueHours"]
        c["assignedWorkerName"] = workers_map.get(c.get("assignedWorkerId"), None)
        master_id = c.get("masterTicketId") or c["complaintId"]
        c["associatedReportCount"] = db.count_associated_reports(master_id)
        enriched.append(c)
    return {"complaints": enriched}


@app.get("/api/complaints/{complaint_id}")
def get_complaint_detail(complaint_id: str, user: dict = Depends(get_current_user)):
    c = db.get_complaint(complaint_id)
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found.")

    role = user.get("role")
    if role == "citizen" and c["userId"] != user["userId"]:
        raise HTTPException(status_code=403, detail="Access denied to another citizen's complaint record.")
    if role == "worker" and c.get("assignedWorkerId") != user["userId"]:
        raise HTTPException(status_code=403, detail="Complaint is not assigned to you.")

    overdue = sla_rti_service.compute_overdue_info(c)
    c["isOverdue"] = overdue["isOverdue"]
    c["overdueDays"] = overdue["overdueDays"]
    c["overdueHours"] = overdue["overdueHours"]
    master_id = c.get("masterTicketId") or c["complaintId"]
    c["associatedReportCount"] = db.count_associated_reports(master_id)

    citizen = db.get_user_by_id(c["userId"]) if role in ("authority", "admin") else None

    return {
        "complaint": c,
        "citizen": citizen,
        "history": db.get_status_history(complaint_id),
        "repairEvidence": db.list_repair_evidence(complaint_id),
    }


@app.patch("/api/complaints/{complaint_id}/authority-update")
def authority_update_complaint(
    complaint_id: str,
    req: AuthorityUpdateRequest,
    user: dict = Depends(require_authority),
):
    existing = db.get_complaint(complaint_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Complaint not found.")

    updates = {}
    if req.category:
        if req.category not in VALID_CATEGORIES:
            raise HTTPException(status_code=400, detail="Invalid category.")
        updates["category"] = req.category

    if req.severity:
        if req.severity not in VALID_SEVERITIES:
            raise HTTPException(status_code=400, detail="Invalid severity.")
        updates["severity"] = req.severity

    if req.assignedWorkerId is not None:
        updates["assignedWorkerId"] = req.assignedWorkerId or None

    if req.deadline is not None:
        updates["deadline"] = req.deadline or None

    old_status = existing["status"]
    new_status = req.status or old_status
    if req.status:
        if req.status not in VALID_STATUSES:
            raise HTTPException(status_code=400, detail="Invalid status.")
        updates["status"] = req.status

    updated = db.update_complaint(complaint_id, updates)

    if req.status and req.status != old_status:
        db.add_status_history(
            complaint_id=complaint_id,
            old_status=old_status,
            new_status=req.status,
            updated_by=user["userId"],
            updated_by_role=user["role"],
            note=req.note or f"Status updated from {old_status} to {req.status} by authority.",
        )

        # Citizen status notifications matching required milestones
        msg_map = {
            "Under Review": f"Your complaint {complaint_id} is now Under Review by municipal staff.",
            "Assigned": f"Work has been assigned for complaint {complaint_id}.",
            "In Progress": f"Repair work has started on your complaint {complaint_id}.",
            "Resolved": f"Your complaint {complaint_id} has been marked Resolved.",
            "Rejected": f"Complaint {complaint_id} was closed/rejected by municipal review.",
        }
        db.add_notification(
            user_id=existing["userId"],
            complaint_id=complaint_id,
            message=msg_map.get(req.status, f"Complaint {complaint_id} status changed to {req.status}."),
        )

    if req.assignedWorkerId and req.assignedWorkerId != existing.get("assignedWorkerId"):
        db.add_notification(
            user_id=req.assignedWorkerId,
            complaint_id=complaint_id,
            message=f"New civic repair assigned: {complaint_id} ({updated['category']}, {updated['severity']}).",
        )

    return {"complaint": updated}


@app.post("/api/complaints/{complaint_id}/review-duplicate")
def review_duplicate_complaint(
    complaint_id: str,
    req: DuplicateReviewRequest,
    user: dict = Depends(require_authority),
):
    existing = db.get_complaint(complaint_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Complaint not found.")

    if req.action == "link":
        master_id = req.masterTicketId or existing.get("potentialDuplicateOf")
        if not master_id or not db.get_complaint(master_id):
            raise HTTPException(status_code=400, detail="Valid masterTicketId is required to link.")
        updated = db.update_complaint(complaint_id, {
            "masterTicketId": master_id,
            "potentialDuplicateOf": None,
            "duplicateStatus": "linked_duplicate",
        })
        db.add_status_history(
            complaint_id, existing["status"], existing["status"],
            user["userId"], user["role"], f"Linked to master ticket {master_id} after authority review."
        )
        return {"complaint": updated}

    if req.action == "keep_separate":
        updated = db.update_complaint(complaint_id, {
            "masterTicketId": None,
            "potentialDuplicateOf": None,
            "duplicateStatus": "unique_verified",
        })
        db.add_status_history(
            complaint_id, existing["status"], existing["status"],
            user["userId"], user["role"], "Confirmed as distinct complaint after authority duplicate review."
        )
        return {"complaint": updated}

    raise HTTPException(status_code=400, detail="Action must be 'link' or 'keep_separate'.")


# ---------------- Repair Verification Endpoints ----------------

@app.post("/api/repairs/{complaint_id}/submit")
async def submit_repair_verification(
    complaint_id: str,
    afterImage: UploadFile = File(...),
    workerNote: str = Form(""),
    user: dict = Depends(require_authority_or_worker),
):
    complaint = db.get_complaint(complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    if user["role"] == "worker" and complaint.get("assignedWorkerId") != user["userId"]:
        raise HTTPException(status_code=403, detail="You can only upload repair evidence for complaints assigned to you.")

    if afterImage.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="After-repair image must be JPEG, PNG, or WebP.")
    after_bytes = await afterImage.read()
    ext = validate_image_bytes(after_bytes)

    # Save after-repair image (data URL on Vercel serverless, disk locally)
    if IS_VERCEL:
        after_url = compress_to_data_url(after_bytes)
    else:
        repair_dir = UPLOAD_DIR / "repairs"
        repair_dir.mkdir(parents=True, exist_ok=True)
        fname = f"after-{complaint_id}-{secrets.token_hex(4)}{ext}"
        (repair_dir / fname).write_bytes(after_bytes)
        after_url = f"/uploads/repairs/{fname}"

    # Read before-image bytes (local uploads, base64 data URL, or remote Firebase Storage URL)
    before_bytes = None
    before_mime = "image/jpeg"
    before_url = complaint.get("imageUrl")
    if before_url and before_url.startswith("/uploads/"):
        rel = before_url.replace("/uploads/", "", 1)
        local_before = UPLOAD_DIR / rel
        if local_before.exists():
            before_bytes = local_before.read_bytes()
            if local_before.suffix.lower() == ".png":
                before_mime = "image/png"
    elif before_url and before_url.startswith("data:image/") and ";base64," in before_url:
        try:
            header, b64_part = before_url.split(";base64,", 1)
            before_mime = header.replace("data:", "", 1)
            before_bytes = base64.b64decode(b64_part)
        except Exception:
            before_bytes = None
    elif before_url and before_url.startswith("https://"):
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                r = await client.get(before_url)
                if r.status_code == 200 and len(r.content) <= MAX_IMAGE_BYTES:
                    before_bytes = r.content
                    before_mime = r.headers.get("content-type", "image/jpeg")
        except Exception:
            before_bytes = None

    ai_verdict = await gemini_service.verify_repair_with_gemini(
        description=complaint["description"],
        before_bytes=before_bytes,
        before_mime=before_mime,
        after_bytes=after_bytes,
        after_mime=afterImage.content_type,
    )

    evidence = db.create_repair_evidence({
        "complaintId": complaint_id,
        "beforeImage": before_url,
        "afterImage": after_url,
        "aiVerification": ai_verdict,
        "finalDecision": "Pending Authority Review",
        "reviewedBy": None,
        "workerId": user["userId"],
    })

    # Move status to In Progress if still Assigned (NEVER auto-resolve!)
    if complaint["status"] == "Assigned":
        db.update_complaint(complaint_id, {"status": "In Progress"})
        db.add_status_history(
            complaint_id, "Assigned", "In Progress", user["userId"], user["role"],
            workerNote or "Worker uploaded after-repair photo; awaiting authority verification."
        )
        db.add_notification(
            complaint["userId"], complaint_id,
            f"Repair evidence uploaded for {complaint_id}; awaiting final municipal verification."
        )

    return {"evidence": evidence}


@app.get("/api/repairs")
def list_all_repairs(user: dict = Depends(require_authority_or_worker)):
    evidences = db.list_repair_evidence()
    if user.get("role") == "worker":
        assigned_ids = {
            c["complaintId"]
            for c in db.list_complaints(assigned_worker_id=user["userId"])
        }
        evidences = [e for e in evidences if e["complaintId"] in assigned_ids]
    return {"repairEvidence": evidences}


@app.post("/api/repairs/{evidence_id}/decision")
def authority_repair_decision(
    evidence_id: str,
    req: RepairDecisionRequest,
    user: dict = Depends(require_authority),
):
    all_ev = db.list_repair_evidence()
    target = next((e for e in all_ev if e["evidenceId"] == evidence_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Repair evidence record not found.")

    cid = target["complaintId"]
    complaint = db.get_complaint(cid)
    if not complaint:
        raise HTTPException(status_code=404, detail="Associated complaint not found.")

    updated_ev = db.update_repair_evidence(evidence_id, req.decision, user["userId"])

    if req.decision.startswith("Approved"):
        old_s = complaint["status"]
        db.update_complaint(cid, {"status": "Resolved"})
        db.add_status_history(
            cid, old_s, "Resolved", user["userId"], user["role"],
            req.note or "Authority verified after-repair photo and marked complaint Resolved."
        )
        db.add_notification(
            complaint["userId"], cid,
            f"Great news! Your complaint {cid} has been verified and marked Resolved."
        )
    else:
        old_s = complaint["status"]
        db.update_complaint(cid, {"status": "In Progress"})
        db.add_status_history(
            cid, old_s, "In Progress", user["userId"], user["role"],
            req.note or "Authority rejected repair verification; rework requested."
        )
        if complaint.get("assignedWorkerId"):
            db.add_notification(
                complaint["assignedWorkerId"], cid,
                f"Rework requested on {cid}: Authority did not approve repair evidence."
            )

    return {"evidence": updated_ev, "complaint": db.get_complaint(cid)}


# ---------------- Notifications ----------------

@app.get("/api/notifications")
def get_notifications(user: dict = Depends(get_current_user)):
    return {"notifications": db.list_notifications(user["userId"])}


@app.post("/api/notifications/{notification_id}/read")
def mark_read(notification_id: str, user: dict = Depends(get_current_user)):
    ok = db.mark_notification_read(notification_id, user["userId"])
    return {"updated": ok}


# ---------------- SLA & RTI Escalation ----------------

@app.post("/api/sla/scan-overdue")
def scan_sla(user: dict = Depends(require_authority)):
    complaints = db.list_complaints()
    authorities = [u["userId"] for u in db.list_users_by_role("authority")]
    existing_notifs = []
    for aid in authorities:
        existing_notifs.extend(db.list_notifications(aid))
    overdue_items = sla_rti_service.scan_and_notify_overdue(
        complaints, authorities, existing_notifs, db.add_notification
    )
    return {"overdueCount": len(overdue_items), "overdueComplaints": overdue_items}


@app.post("/api/rti/draft/{complaint_id}")
def generate_rti(complaint_id: str, user: dict = Depends(get_current_user)):
    complaint = db.get_complaint(complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    if user["role"] == "citizen" and complaint["userId"] != user["userId"]:
        raise HTTPException(status_code=403, detail="You can only generate an RTI draft for your own complaint.")

    draft = sla_rti_service.generate_rti_draft(complaint, applicant_name=user.get("name", "Concerned Citizen"))
    return draft


# ---------------- WhatsApp Business API Architecture ----------------

@app.get("/api/whatsapp/status")
def whatsapp_status():
    return whatsapp_service.get_whatsapp_architecture_status()


@app.get("/api/whatsapp/webhook")
def whatsapp_webhook_verify(
    hub_mode: Optional[str] = Query(None, alias="hub.mode"),
    hub_verify_token: Optional[str] = Query(None, alias="hub.verify_token"),
    hub_challenge: Optional[str] = Query(None, alias="hub.challenge"),
):
    ok, challenge = whatsapp_service.verify_webhook_challenge(hub_mode, hub_verify_token, hub_challenge)
    if not ok:
        raise HTTPException(status_code=403, detail="Invalid WhatsApp webhook verify token.")
    return PlainTextResponse(content=challenge)


@app.post("/api/whatsapp/webhook")
def whatsapp_webhook_receive(payload: dict):
    parsed = whatsapp_service.parse_whatsapp_webhook_payload(payload)
    return parsed


# ---------------- Contact Us, Support Center & Feedback ----------------

@app.post("/api/contact")
def submit_contact_request(req: ContactSubmissionRequest):
    if "@" not in req.email:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    cat = "support" if req.category == "support" else "contact"
    record = db.create_contact_submission(req.name, req.email, req.subject, req.message, cat)
    return {"submission": record}


@app.get("/api/contact")
def get_contact_requests(user: dict = Depends(require_authority)):
    return {"submissions": db.list_contact_submissions()}


@app.post("/api/feedback")
def submit_feedback(req: FeedbackRequest):
    record = db.create_feedback_submission(req.rating, req.category, req.message, req.email)
    return {"feedback": record}


@app.post("/api/support/chat")
async def support_chat(req: SupportChatRequest):
    result = await n8n_chat_service.handle_support_chat(
        message=req.message,
        session_id=req.sessionId or "web-support",
        language=req.language or "en",
    )
    return result


# ---------------- Demo Dataset Helper (Authority-triggered Only) ----------------

@app.post("/api/complaints/seed-demo")
def seed_demo_data(user: dict = Depends(require_authority)):
    """
    Explicit demo helper for college presentation: inserts realistic sample civic issues
    including an overdue complaint (to test SLA + RTI) and a duplicate pair (to test Scikit-Learn).
    """
    if len(db.list_complaints()) >= 4:
        return {"seeded": False, "message": "Database already contains civic complaints."}

    now = datetime.now(timezone.utc)
    past_deadline = (now - timedelta(days=3)).isoformat()
    future_deadline = (now + timedelta(days=2)).isoformat()

    demo_items = [
        {
            "complaintId": "CH-2026-DEMO01",
            "userId": user["userId"],
            "description": "Deep dangerous pothole near Sector 14 Main Market Gate causing two-wheeler skids and traffic congestion.",
            "category": "Roads",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "address": "Sector 14 Main Market Road, Ward 4",
            "severity": "High",
            "status": "Assigned",
            "assignedWorkerId": "worker-field-01",
            "deadline": past_deadline,
            "aiAnalysis": {
                "detectedProblem": "Severe asphalt pothole on arterial market road",
                "suggestedCategory": "Roads",
                "severity": "High",
                "shortExplanation": "Large road depression poses safety hazard to commuters.",
                "recommendedPriority": "High Priority (Within 24 Hours)",
                "aiSource": "demo-seed",
                "isPreliminarySuggestion": True,
            },
        },
        {
            "complaintId": "CH-2026-DEMO02",
            "userId": user["userId"],
            "description": "Overflowing municipal garbage bin near Central Park Block B attracting stray animals and foul odor.",
            "category": "Garbage",
            "latitude": 28.6210,
            "longitude": 77.2155,
            "address": "Central Park Block B, Ward 7",
            "severity": "Medium",
            "status": "In Progress",
            "assignedWorkerId": "worker-field-02",
            "deadline": future_deadline,
            "aiAnalysis": {
                "detectedProblem": "Uncollected solid waste overflow",
                "suggestedCategory": "Garbage",
                "severity": "Medium",
                "shortExplanation": "Sanitation clearance required to prevent hygiene issue.",
                "recommendedPriority": "Standard Queue (Within 48 Hours)",
                "aiSource": "demo-seed",
                "isPreliminarySuggestion": True,
            },
        },
        {
            "complaintId": "CH-2026-DEMO03",
            "userId": user["userId"],
            "description": "Three consecutive streetlights not working along University Link Road creating dark blind spot at night.",
            "category": "Streetlights",
            "latitude": 28.6095,
            "longitude": 77.2020,
            "address": "University Link Road, Ward 2",
            "severity": "High",
            "status": "Resolved",
            "assignedWorkerId": "worker-field-02",
            "deadline": future_deadline,
            "aiAnalysis": {
                "detectedProblem": "Non-functional street lighting stretch",
                "suggestedCategory": "Streetlights",
                "severity": "High",
                "shortExplanation": "Poor nighttime visibility increases pedestrian risk.",
                "recommendedPriority": "High Priority (Within 24-48 Hours)",
                "aiSource": "demo-seed",
                "isPreliminarySuggestion": True,
            },
        },
        {
            "complaintId": "CH-2026-DEMO04",
            "userId": user["userId"],
            "description": "Main drinking water supply pipeline leaking heavily near Metro Pillar 42 wasting clean water.",
            "category": "Water",
            "latitude": 28.6182,
            "longitude": 77.2240,
            "address": "Metro Pillar 42 Junction, Ward 5",
            "severity": "Critical",
            "status": "Under Review",
            "assignedWorkerId": None,
            "deadline": past_deadline,
            "aiAnalysis": {
                "detectedProblem": "Pressurized potable water pipe leak",
                "suggestedCategory": "Water",
                "severity": "Critical",
                "shortExplanation": "Continuous water loss and potential roadbed erosion.",
                "recommendedPriority": "Immediate (Within 12 Hours)",
                "aiSource": "demo-seed",
                "isPreliminarySuggestion": True,
            },
        },
    ]

    for item in demo_items:
        if not db.get_complaint(item["complaintId"]):
            c = db.create_complaint(item)
            db.add_status_history(c["complaintId"], None, "Submitted", user["userId"], "citizen", "Submitted via demo dataset.")
            if c["status"] != "Submitted":
                db.add_status_history(c["complaintId"], "Submitted", c["status"], user["userId"], "authority", f"Demo status set to {c['status']}.")

    return {"seeded": True, "count": len(demo_items)}


# ---------------- Static Files & Frontend Pages ----------------

if UPLOAD_DIR.is_dir():
    app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
if (FRONTEND_DIR / "css").is_dir():
    app.mount("/css", StaticFiles(directory=str(FRONTEND_DIR / "css")), name="css")
if (FRONTEND_DIR / "js").is_dir():
    app.mount("/js", StaticFiles(directory=str(FRONTEND_DIR / "js")), name="js")


@app.get("/")
def serve_index():
    index_path = FRONTEND_DIR / "index.html"
    if index_path.is_file():
        return FileResponse(str(index_path))
    return {"service": "community-hero-api", "status": "ok"}


@app.get("/{page_name}.html")
def serve_html(page_name: str):
    target = (FRONTEND_DIR / f"{page_name}.html").resolve()
    if not str(target).startswith(str(FRONTEND_DIR.resolve())) or not target.exists():
        raise HTTPException(status_code=404, detail="Page not found.")
    return FileResponse(str(target))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host=HOST, port=PORT, reload=True)

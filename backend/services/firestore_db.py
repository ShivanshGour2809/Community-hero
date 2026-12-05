"""
Cloud Firestore Persistence Layer for Community Hero (`community-hero-5babe`)
Implements the exact 5 Firestore collections with the same repository interface as `local_db.py`:
- users
- complaints
- notifications
- statusHistory
- repairEvidence
"""
import secrets
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from firebase_admin import auth as fb_auth
from firebase_admin import firestore
from google.cloud.firestore_v1.base_query import FieldFilter

from services import local_db


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _db():
    return firestore.client()


def init_db() -> None:
    """
    Ensure default Authority & Field Worker accounts exist in Firebase Auth
    and in the Firestore `users` collection for immediate demo/testing.
    """
    db = _db()
    default_accounts = [
        ("auth-officer-01", "Municipal Commissioner (Admin)", "authority@communityhero.gov.in", "9800000001", "Authority@123", "authority"),
        ("worker-field-01", "Ramesh Kumar (Field Engineer)", "worker1@communityhero.gov.in", "9800000002", "Worker@123", "worker"),
        ("worker-field-02", "Anita Sharma (Sanitation & Lights)", "worker2@communityhero.gov.in", "9800000003", "Worker@123", "worker"),
    ]
    for uid, name, email, mobile, pw, role in default_accounts:
        actual_uid = uid
        try:
            u = fb_auth.get_user_by_email(email)
            actual_uid = u.uid
        except Exception:
            try:
                u = fb_auth.create_user(uid=uid, email=email, password=pw, display_name=name)
                actual_uid = u.uid
            except Exception:
                pass

        doc_ref = db.collection("users").document(actual_uid)
        if not doc_ref.get().exists:
            doc_ref.set({
                "userId": actual_uid,
                "name": name,
                "email": email,
                "mobile": mobile,
                "role": role,
                "createdAt": utc_now_iso(),
            })

        cred_ref = db.collection("authCredentials").document(actual_uid)
        if not cred_ref.get().exists:
            cred_ref.set({
                "userId": actual_uid,
                "email": email.lower(),
                "passwordHash": local_db.hash_password(pw),
            })


# --- Token / Auth Helpers ---

def decode_access_token(token: str) -> Optional[dict]:
    return local_db.decode_access_token(token)


def create_access_token(user: dict, expires_hours: int = 24) -> str:
    return local_db.create_access_token(user, expires_hours)


def create_user(name: str, email: str, mobile: str, password: str, role: str = "citizen") -> dict:
    email_clean = email.strip().lower()
    try:
        fb_auth.get_user_by_email(email_clean)
        raise ValueError("An account with this email already exists.")
    except ValueError:
        raise
    except Exception:
        pass

    fb_user = fb_auth.create_user(
        email=email_clean,
        password=password,
        display_name=name.strip(),
    )
    user_doc = {
        "userId": fb_user.uid,
        "name": name.strip(),
        "email": email_clean,
        "mobile": mobile.strip(),
        "role": role,
        "createdAt": utc_now_iso(),
    }
    _db().collection("users").document(fb_user.uid).set(user_doc)
    _db().collection("authCredentials").document(fb_user.uid).set({
        "userId": fb_user.uid,
        "email": email_clean,
        "passwordHash": local_db.hash_password(password),
    })
    return user_doc


def authenticate_user(email: str, password: str) -> Optional[dict]:
    email_clean = email.strip().lower()
    docs = list(_db().collection("authCredentials").where(filter=FieldFilter("email", "==", email_clean)).stream())
    if not docs:
        return None
    cred = docs[0].to_dict()
    if not local_db.verify_password(password, cred.get("passwordHash", "")):
        return None
    return get_user_by_id(cred["userId"])


def get_user_by_id(user_id: str) -> Optional[dict]:
    snap = _db().collection("users").document(user_id).get()
    return snap.to_dict() if snap.exists else None


def list_users_by_role(role: str) -> List[dict]:
    docs = _db().collection("users").where(filter=FieldFilter("role", "==", role)).stream()
    return [d.to_dict() for d in docs]


# --- Notifications ---

def add_notification(user_id: str, complaint_id: str, message: str) -> dict:
    nid = f"ntf-{secrets.token_hex(6)}"
    doc = {
        "notificationId": nid,
        "userId": user_id,
        "complaintId": complaint_id,
        "message": message,
        "read": False,
        "createdAt": utc_now_iso(),
    }
    _db().collection("notifications").document(nid).set(doc)
    return doc


def list_notifications(user_id: str) -> List[dict]:
    docs = _db().collection("notifications").where(filter=FieldFilter("userId", "==", user_id)).stream()
    items = [d.to_dict() for d in docs]
    items.sort(key=lambda x: x.get("createdAt", ""), reverse=True)
    return items[:50]


def mark_notification_read(notification_id: str, user_id: str) -> bool:
    ref = _db().collection("notifications").document(notification_id)
    snap = ref.get()
    if not snap.exists:
        return False
    data = snap.to_dict()
    if data.get("userId") != user_id:
        return False
    ref.update({"read": True})
    return True


# --- Status History ---

def add_status_history(
    complaint_id: str,
    old_status: Optional[str],
    new_status: str,
    updated_by: str,
    updated_by_role: str,
    note: str = "",
) -> dict:
    hid = f"hst-{secrets.token_hex(6)}"
    doc = {
        "historyId": hid,
        "complaintId": complaint_id,
        "oldStatus": old_status,
        "newStatus": new_status,
        "updatedBy": updated_by,
        "updatedByRole": updated_by_role,
        "note": note,
        "timestamp": utc_now_iso(),
    }
    _db().collection("statusHistory").document(hid).set(doc)
    return doc


def get_status_history(complaint_id: str) -> List[dict]:
    docs = _db().collection("statusHistory").where(filter=FieldFilter("complaintId", "==", complaint_id)).stream()
    items = [d.to_dict() for d in docs]
    items.sort(key=lambda x: x.get("timestamp", ""))
    return items


# --- Complaints ---

def generate_complaint_id() -> str:
    return local_db.generate_complaint_id()


def create_complaint(data: Dict[str, Any]) -> dict:
    cid = data.get("complaintId") or generate_complaint_id()
    now = data.get("createdAt") or utc_now_iso()
    doc = {
        "complaintId": cid,
        "userId": data["userId"],
        "imageUrl": data.get("imageUrl"),
        "description": data["description"],
        "category": data["category"],
        "latitude": float(data["latitude"]),
        "longitude": float(data["longitude"]),
        "address": data.get("address", ""),
        "severity": data["severity"],
        "aiAnalysis": data.get("aiAnalysis"),
        "masterTicketId": data.get("masterTicketId"),
        "potentialDuplicateOf": data.get("potentialDuplicateOf"),
        "duplicateStatus": data.get("duplicateStatus", "unique"),
        "status": data.get("status", "Submitted"),
        "assignedWorkerId": data.get("assignedWorkerId"),
        "deadline": data.get("deadline"),
        "createdAt": now,
        "updatedAt": now,
    }
    _db().collection("complaints").document(cid).set(doc)
    return doc


def list_complaints(user_id: Optional[str] = None, assigned_worker_id: Optional[str] = None) -> List[dict]:
    col = _db().collection("complaints")
    if user_id:
        docs = col.where(filter=FieldFilter("userId", "==", user_id)).stream()
    elif assigned_worker_id:
        docs = col.where(filter=FieldFilter("assignedWorkerId", "==", assigned_worker_id)).stream()
    else:
        docs = col.stream()
    items = [d.to_dict() for d in docs]
    items.sort(key=lambda x: x.get("createdAt", ""), reverse=True)
    return items


def get_complaint(complaint_id: str) -> Optional[dict]:
    snap = _db().collection("complaints").document(complaint_id).get()
    return snap.to_dict() if snap.exists else None


def update_complaint(complaint_id: str, updates: Dict[str, Any]) -> Optional[dict]:
    ref = _db().collection("complaints").document(complaint_id)
    if not ref.get().exists:
        return None
    allowed = {
        "category",
        "severity",
        "status",
        "assignedWorkerId",
        "deadline",
        "masterTicketId",
        "potentialDuplicateOf",
        "duplicateStatus",
        "updatedAt",
    }
    filtered = {k: v for k, v in updates.items() if k in allowed}
    filtered["updatedAt"] = utc_now_iso()
    ref.update(filtered)
    return ref.get().to_dict()


def count_associated_reports(master_ticket_id: str) -> int:
    col = _db().collection("complaints")
    master_exists = 1 if col.document(master_ticket_id).get().exists else 0
    linked = list(col.where(filter=FieldFilter("masterTicketId", "==", master_ticket_id)).stream())
    linked_ids = {d.id for d in linked}
    linked_ids.discard(master_ticket_id)
    return master_exists + len(linked_ids)


# --- Repair Evidence ---

def create_repair_evidence(data: Dict[str, Any]) -> dict:
    eid = f"evd-{secrets.token_hex(6)}"
    doc = {
        "evidenceId": eid,
        "complaintId": data["complaintId"],
        "beforeImage": data.get("beforeImage"),
        "afterImage": data["afterImage"],
        "aiVerification": data.get("aiVerification"),
        "finalDecision": data.get("finalDecision", "Pending Authority Review"),
        "reviewedBy": data.get("reviewedBy"),
        "workerId": data.get("workerId"),
        "createdAt": utc_now_iso(),
    }
    _db().collection("repairEvidence").document(eid).set(doc)
    return doc


def list_repair_evidence(complaint_id: Optional[str] = None) -> List[dict]:
    col = _db().collection("repairEvidence")
    docs = col.where(filter=FieldFilter("complaintId", "==", complaint_id)).stream() if complaint_id else col.stream()
    items = [d.to_dict() for d in docs]
    items.sort(key=lambda x: x.get("createdAt", ""), reverse=True)
    return items


def update_repair_evidence(evidence_id: str, final_decision: str, reviewed_by: str) -> Optional[dict]:
    ref = _db().collection("repairEvidence").document(evidence_id)
    if not ref.get().exists:
        return None
    ref.update({"finalDecision": final_decision, "reviewedBy": reviewed_by})
    return ref.get().to_dict()


# --- Contact, Support & Feedback ---

def create_contact_submission(name: str, email: str, subject: str, message: str, category: str = "contact") -> dict:
    sid = f"msg-{secrets.token_hex(6)}"
    doc = {
        "submissionId": sid,
        "name": name.strip(),
        "email": email.strip().lower(),
        "subject": subject.strip(),
        "message": message.strip(),
        "category": category,
        "status": "received",
        "createdAt": utc_now_iso(),
    }
    _db().collection("contactSubmissions").document(sid).set(doc)
    return doc


def list_contact_submissions() -> List[dict]:
    docs = _db().collection("contactSubmissions").stream()
    items = [d.to_dict() for d in docs]
    items.sort(key=lambda x: x.get("createdAt", ""), reverse=True)
    return items[:100]


def create_feedback_submission(rating: int, category: str, message: str, email: Optional[str] = None) -> dict:
    fid = f"fbk-{secrets.token_hex(6)}"
    doc = {
        "feedbackId": fid,
        "rating": int(rating),
        "category": category.strip(),
        "message": message.strip(),
        "email": (email or "").strip().lower() or None,
        "createdAt": utc_now_iso(),
    }
    _db().collection("feedbackSubmissions").document(fid).set(doc)
    return doc

"""
Local SQLite Persistence Mirror for Community Hero
Mirrors the exact 5 Firestore collections when Firebase credentials are not yet configured:
- users (userId, name, email, mobile, role, createdAt)
- complaints (complaintId, userId, imageUrl, description, category, latitude, longitude, address,
              severity, aiAnalysis, masterTicketId, potentialDuplicateOf, duplicateStatus,
              status, assignedWorkerId, deadline, createdAt, updatedAt)
- notifications (notificationId, userId, complaintId, message, read, createdAt)
- statusHistory (historyId, complaintId, oldStatus, newStatus, updatedBy, updatedByRole, note, timestamp)
- repairEvidence (evidenceId, complaintId, beforeImage, afterImage, aiVerification,
                  finalDecision, reviewedBy, workerId, createdAt)
"""
import base64
import hashlib
import hmac
import json
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from config import APP_SECRET_KEY, DB_PATH


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def hash_password(password: str, salt: Optional[str] = None) -> str:
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, hex_dk = stored_hash.split("$", 1)
        return hmac.compare_digest(hash_password(password, salt), f"{salt}${hex_dk}")
    except Exception:
        return False


def create_access_token(user: dict, expires_hours: int = 24) -> str:
    payload = {
        "userId": user["userId"],
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
        "exp": (datetime.now(timezone.utc) + timedelta(hours=expires_hours)).timestamp(),
    }
    raw = base64.urlsafe_b64encode(json.dumps(payload).encode("utf-8")).decode("utf-8")
    sig = hmac.new(APP_SECRET_KEY.encode("utf-8"), raw.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{raw}.{sig}"


def decode_access_token(token: str) -> Optional[dict]:
    try:
        raw, sig = token.split(".", 1)
        expected = hmac.new(APP_SECRET_KEY.encode("utf-8"), raw.encode("utf-8"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        payload = json.loads(base64.urlsafe_b64decode(raw.encode("utf-8")).decode("utf-8"))
        if payload.get("exp", 0) < datetime.now(timezone.utc).timestamp():
            return None
        return payload
    except Exception:
        return None


def init_db() -> None:
    """Initialize SQLite tables and default role accounts (Authority + Field Workers)."""
    conn = get_conn()
    cur = conn.cursor()

    cur.executescript("""
    CREATE TABLE IF NOT EXISTS users (
        userId TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        mobile TEXT NOT NULL,
        passwordHash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'citizen',
        createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS complaints (
        complaintId TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        imageUrl TEXT,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        address TEXT,
        severity TEXT NOT NULL,
        aiAnalysis TEXT,
        masterTicketId TEXT,
        potentialDuplicateOf TEXT,
        duplicateStatus TEXT DEFAULT 'unique',
        status TEXT NOT NULL DEFAULT 'Submitted',
        assignedWorkerId TEXT,
        deadline TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
        notificationId TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        complaintId TEXT NOT NULL,
        message TEXT NOT NULL,
        read INTEGER NOT NULL DEFAULT 0,
        createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS statusHistory (
        historyId TEXT PRIMARY KEY,
        complaintId TEXT NOT NULL,
        oldStatus TEXT,
        newStatus TEXT NOT NULL,
        updatedBy TEXT NOT NULL,
        updatedByRole TEXT NOT NULL,
        note TEXT,
        timestamp TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS repairEvidence (
        evidenceId TEXT PRIMARY KEY,
        complaintId TEXT NOT NULL,
        beforeImage TEXT,
        afterImage TEXT NOT NULL,
        aiVerification TEXT,
        finalDecision TEXT DEFAULT 'Pending Authority Review',
        reviewedBy TEXT,
        workerId TEXT,
        createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contactSubmissions (
        submissionId TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'contact',
        status TEXT NOT NULL DEFAULT 'received',
        createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedbackSubmissions (
        feedbackId TEXT PRIMARY KEY,
        rating INTEGER NOT NULL,
        category TEXT NOT NULL,
        message TEXT NOT NULL,
        email TEXT,
        createdAt TEXT NOT NULL
    );
    """)

    # Seed default municipal authority & worker accounts for immediate testing/demo
    default_accounts = [
        ("auth-officer-01", "Municipal Commissioner (Admin)", "authority@communityhero.gov.in", "9800000001", "Authority@123", "authority"),
        ("worker-field-01", "Ramesh Kumar (Field Engineer)", "worker1@communityhero.gov.in", "9800000002", "Worker@123", "worker"),
        ("worker-field-02", "Anita Sharma (Sanitation & Lights)", "worker2@communityhero.gov.in", "9800000003", "Worker@123", "worker"),
    ]
    for uid, name, email, mobile, pw, role in default_accounts:
        existing = cur.execute("SELECT userId FROM users WHERE email = ?", (email,)).fetchone()
        if not existing:
            cur.execute(
                "INSERT INTO users (userId, name, email, mobile, passwordHash, role, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (uid, name, email, mobile, hash_password(pw), role, utc_now_iso()),
            )

    conn.commit()
    conn.close()


def _row_to_complaint(row: sqlite3.Row) -> dict:
    d = dict(row)
    if d.get("aiAnalysis"):
        try:
            d["aiAnalysis"] = json.loads(d["aiAnalysis"])
        except Exception:
            pass
    return d


def _row_to_evidence(row: sqlite3.Row) -> dict:
    d = dict(row)
    if d.get("aiVerification"):
        try:
            d["aiVerification"] = json.loads(d["aiVerification"])
        except Exception:
            pass
    return d


# --- User Operations ---

def create_user(name: str, email: str, mobile: str, password: str, role: str = "citizen") -> dict:
    conn = get_conn()
    cur = conn.cursor()
    if cur.execute("SELECT 1 FROM users WHERE lower(email) = lower(?)", (email,)).fetchone():
        conn.close()
        raise ValueError("An account with this email already exists.")
    uid = f"usr-{secrets.token_hex(6)}"
    now = utc_now_iso()
    cur.execute(
        "INSERT INTO users (userId, name, email, mobile, passwordHash, role, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (uid, name.strip(), email.strip().lower(), mobile.strip(), hash_password(password), role, now),
    )
    conn.commit()
    user = dict(cur.execute("SELECT userId, name, email, mobile, role, createdAt FROM users WHERE userId = ?", (uid,)).fetchone())
    conn.close()
    return user


def authenticate_user(email: str, password: str) -> Optional[dict]:
    conn = get_conn()
    row = conn.execute("SELECT * FROM users WHERE lower(email) = lower(?)", (email.strip(),)).fetchone()
    conn.close()
    if not row or not verify_password(password, row["passwordHash"]):
        return None
    d = dict(row)
    d.pop("passwordHash", None)
    return d


def get_user_by_id(user_id: str) -> Optional[dict]:
    conn = get_conn()
    row = conn.execute("SELECT userId, name, email, mobile, role, createdAt FROM users WHERE userId = ?", (user_id,)).fetchone()
    conn.close()
    return dict(row) if row else None


def list_users_by_role(role: str) -> List[dict]:
    conn = get_conn()
    rows = conn.execute("SELECT userId, name, email, mobile, role, createdAt FROM users WHERE role = ?", (role,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]


# --- Notification & History Helpers ---

def add_notification(user_id: str, complaint_id: str, message: str) -> dict:
    conn = get_conn()
    nid = f"ntf-{secrets.token_hex(6)}"
    now = utc_now_iso()
    conn.execute(
        "INSERT INTO notifications (notificationId, userId, complaintId, message, read, createdAt) VALUES (?, ?, ?, ?, 0, ?)",
        (nid, user_id, complaint_id, message, now),
    )
    conn.commit()
    conn.close()
    return {"notificationId": nid, "userId": user_id, "complaintId": complaint_id, "message": message, "read": False, "createdAt": now}


def list_notifications(user_id: str) -> List[dict]:
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT 50",
        (user_id,),
    ).fetchall()
    conn.close()
    result = []
    for r in rows:
        d = dict(r)
        d["read"] = bool(d["read"])
        result.append(d)
    return result


def mark_notification_read(notification_id: str, user_id: str) -> bool:
    conn = get_conn()
    cur = conn.execute(
        "UPDATE notifications SET read = 1 WHERE notificationId = ? AND userId = ?",
        (notification_id, user_id),
    )
    conn.commit()
    changed = cur.rowcount > 0
    conn.close()
    return changed


def add_status_history(
    complaint_id: str,
    old_status: Optional[str],
    new_status: str,
    updated_by: str,
    updated_by_role: str,
    note: str = "",
) -> dict:
    conn = get_conn()
    hid = f"hst-{secrets.token_hex(6)}"
    now = utc_now_iso()
    conn.execute(
        "INSERT INTO statusHistory (historyId, complaintId, oldStatus, newStatus, updatedBy, updatedByRole, note, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (hid, complaint_id, old_status, new_status, updated_by, updated_by_role, note, now),
    )
    conn.commit()
    conn.close()
    return {
        "historyId": hid,
        "complaintId": complaint_id,
        "oldStatus": old_status,
        "newStatus": new_status,
        "updatedBy": updated_by,
        "updatedByRole": updated_by_role,
        "note": note,
        "timestamp": now,
    }


def get_status_history(complaint_id: str) -> List[dict]:
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM statusHistory WHERE complaintId = ? ORDER BY timestamp ASC",
        (complaint_id,),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


# --- Complaint CRUD ---

def generate_complaint_id() -> str:
    year = datetime.now(timezone.utc).year
    suffix = secrets.token_hex(2).upper() + str(secrets.randbelow(90) + 10)
    return f"CH-{year}-{suffix}"


def create_complaint(data: Dict[str, Any]) -> dict:
    conn = get_conn()
    cid = data.get("complaintId") or generate_complaint_id()
    now = data.get("createdAt") or utc_now_iso()
    ai_json = json.dumps(data.get("aiAnalysis")) if data.get("aiAnalysis") is not None else None
    conn.execute(
        """INSERT INTO complaints (
            complaintId, userId, imageUrl, description, category, latitude, longitude, address,
            severity, aiAnalysis, masterTicketId, potentialDuplicateOf, duplicateStatus,
            status, assignedWorkerId, deadline, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            cid,
            data["userId"],
            data.get("imageUrl"),
            data["description"],
            data["category"],
            float(data["latitude"]),
            float(data["longitude"]),
            data.get("address", ""),
            data["severity"],
            ai_json,
            data.get("masterTicketId"),
            data.get("potentialDuplicateOf"),
            data.get("duplicateStatus", "unique"),
            data.get("status", "Submitted"),
            data.get("assignedWorkerId"),
            data.get("deadline"),
            now,
            now,
        ),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM complaints WHERE complaintId = ?", (cid,)).fetchone()
    conn.close()
    return _row_to_complaint(row)


def list_complaints(user_id: Optional[str] = None, assigned_worker_id: Optional[str] = None) -> List[dict]:
    conn = get_conn()
    if user_id:
        rows = conn.execute(
            "SELECT * FROM complaints WHERE userId = ? ORDER BY createdAt DESC", (user_id,)
        ).fetchall()
    elif assigned_worker_id:
        rows = conn.execute(
            "SELECT * FROM complaints WHERE assignedWorkerId = ? ORDER BY createdAt DESC",
            (assigned_worker_id,),
        ).fetchall()
    else:
        rows = conn.execute("SELECT * FROM complaints ORDER BY createdAt DESC").fetchall()
    conn.close()
    return [_row_to_complaint(r) for r in rows]


def get_complaint(complaint_id: str) -> Optional[dict]:
    conn = get_conn()
    row = conn.execute("SELECT * FROM complaints WHERE complaintId = ?", (complaint_id,)).fetchone()
    conn.close()
    return _row_to_complaint(row) if row else None


def update_complaint(complaint_id: str, updates: Dict[str, Any]) -> Optional[dict]:
    if not updates:
        return get_complaint(complaint_id)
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

    cols = ", ".join(f"{k} = ?" for k in filtered.keys())
    vals = list(filtered.values()) + [complaint_id]
    conn = get_conn()
    conn.execute(f"UPDATE complaints SET {cols} WHERE complaintId = ?", vals)
    conn.commit()
    row = conn.execute("SELECT * FROM complaints WHERE complaintId = ?", (complaint_id,)).fetchone()
    conn.close()
    return _row_to_complaint(row) if row else None


def count_associated_reports(master_ticket_id: str) -> int:
    conn = get_conn()
    row = conn.execute(
        "SELECT COUNT(*) AS cnt FROM complaints WHERE complaintId = ? OR masterTicketId = ?",
        (master_ticket_id, master_ticket_id),
    ).fetchone()
    conn.close()
    return int(row["cnt"]) if row else 0


# --- Repair Evidence ---

def create_repair_evidence(data: Dict[str, Any]) -> dict:
    conn = get_conn()
    eid = f"evd-{secrets.token_hex(6)}"
    now = utc_now_iso()
    ai_json = json.dumps(data.get("aiVerification")) if data.get("aiVerification") is not None else None
    conn.execute(
        """INSERT INTO repairEvidence (
            evidenceId, complaintId, beforeImage, afterImage, aiVerification,
            finalDecision, reviewedBy, workerId, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            eid,
            data["complaintId"],
            data.get("beforeImage"),
            data["afterImage"],
            ai_json,
            data.get("finalDecision", "Pending Authority Review"),
            data.get("reviewedBy"),
            data.get("workerId"),
            now,
        ),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM repairEvidence WHERE evidenceId = ?", (eid,)).fetchone()
    conn.close()
    return _row_to_evidence(row)


def list_repair_evidence(complaint_id: Optional[str] = None) -> List[dict]:
    conn = get_conn()
    if complaint_id:
        rows = conn.execute(
            "SELECT * FROM repairEvidence WHERE complaintId = ? ORDER BY createdAt DESC",
            (complaint_id,),
        ).fetchall()
    else:
        rows = conn.execute("SELECT * FROM repairEvidence ORDER BY createdAt DESC").fetchall()
    conn.close()
    return [_row_to_evidence(r) for r in rows]


def update_repair_evidence(evidence_id: str, final_decision: str, reviewed_by: str) -> Optional[dict]:
    conn = get_conn()
    conn.execute(
        "UPDATE repairEvidence SET finalDecision = ?, reviewedBy = ? WHERE evidenceId = ?",
        (final_decision, reviewed_by, evidence_id),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM repairEvidence WHERE evidenceId = ?", (evidence_id,)).fetchone()
    conn.close()
    return _row_to_evidence(row) if row else None


# --- Contact, Support & Feedback ---

def create_contact_submission(name: str, email: str, subject: str, message: str, category: str = "contact") -> dict:
    conn = get_conn()
    sid = f"msg-{secrets.token_hex(6)}"
    now = utc_now_iso()
    conn.execute(
        "INSERT INTO contactSubmissions (submissionId, name, email, subject, message, category, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, 'received', ?)",
        (sid, name.strip(), email.strip().lower(), subject.strip(), message.strip(), category, now),
    )
    conn.commit()
    conn.close()
    return {
        "submissionId": sid,
        "name": name.strip(),
        "email": email.strip().lower(),
        "subject": subject.strip(),
        "message": message.strip(),
        "category": category,
        "status": "received",
        "createdAt": now,
    }


def list_contact_submissions() -> List[dict]:
    conn = get_conn()
    rows = conn.execute("SELECT * FROM contactSubmissions ORDER BY createdAt DESC LIMIT 100").fetchall()
    conn.close()
    return [dict(r) for r in rows]


def create_feedback_submission(rating: int, category: str, message: str, email: Optional[str] = None) -> dict:
    conn = get_conn()
    fid = f"fbk-{secrets.token_hex(6)}"
    now = utc_now_iso()
    conn.execute(
        "INSERT INTO feedbackSubmissions (feedbackId, rating, category, message, email, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
        (fid, int(rating), category.strip(), message.strip(), (email or "").strip().lower() or None, now),
    )
    conn.commit()
    conn.close()
    return {
        "feedbackId": fid,
        "rating": int(rating),
        "category": category.strip(),
        "message": message.strip(),
        "email": (email or "").strip().lower() or None,
        "createdAt": now,
    }

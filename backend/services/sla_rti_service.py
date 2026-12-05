"""
SLA Deadline Monitoring & RTI Escalation Draft Service
- Checks overdue complaints where `deadline < now` and status is not Resolved/Rejected.
- Triggers supervisor notifications (caller supplies persistence function so it works with both Firestore & SQLite).
- Generates formal Right to Information (RTI) request drafts for manual review & submission.
  NEVER automatically files an RTI.
"""
from datetime import datetime, timezone
from typing import Callable, List, Optional


def _parse_iso(ts: Optional[str]) -> Optional[datetime]:
    if not ts:
        return None
    try:
        cleaned = ts.replace("Z", "+00:00")
        dt = datetime.fromisoformat(cleaned)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except ValueError:
        return None


def compute_overdue_info(complaint: dict, now: Optional[datetime] = None) -> dict:
    """Evaluate whether a complaint is past its SLA deadline."""
    now = now or datetime.now(timezone.utc)
    status = complaint.get("status", "Submitted")
    deadline_str = complaint.get("deadline")
    if not deadline_str or status in ("Resolved", "Rejected"):
        return {"isOverdue": False, "overdueHours": 0, "overdueDays": 0}

    deadline_dt = _parse_iso(deadline_str)
    if not deadline_dt or now <= deadline_dt:
        return {"isOverdue": False, "overdueHours": 0, "overdueDays": 0}

    delta = now - deadline_dt
    hours = round(delta.total_seconds() / 3600.0, 1)
    days = max(1, int(delta.total_seconds() // 86400))
    return {"isOverdue": True, "overdueHours": hours, "overdueDays": days}


def scan_and_notify_overdue(
    complaints: List[dict],
    supervisor_ids: List[str],
    existing_notifications: List[dict],
    create_notification_fn: Callable[[str, str, str], None],
) -> List[dict]:
    """
    Scan complaints for expired SLA deadlines and notify supervisors idempotently
    (at most one SLA breach alert per complaint).
    """
    now = datetime.now(timezone.utc)
    already_alerted = {
        (n.get("userId"), n.get("complaintId"))
        for n in existing_notifications
        if "SLA OVERDUE" in (n.get("message") or "")
    }

    newly_flagged = []
    for c in complaints:
        info = compute_overdue_info(c, now)
        if info["isOverdue"]:
            newly_flagged.append({
                "complaintId": c["complaintId"],
                "overdueDays": info["overdueDays"],
                "overdueHours": info["overdueHours"],
            })
            for sup_id in supervisor_ids:
                if (sup_id, c["complaintId"]) not in already_alerted:
                    msg = (
                        f"SLA OVERDUE: Complaint {c['complaintId']} ({c.get('category', 'General')}) "
                        f"exceeded deadline ({c.get('deadline')}) by {info['overdueHours']} hrs."
                    )
                    create_notification_fn(sup_id, c["complaintId"], msg)
                    already_alerted.add((sup_id, c["complaintId"]))
    return newly_flagged


def generate_rti_draft(complaint: dict, applicant_name: str = "Concerned Citizen") -> dict:
    """
    Generate a structured RTI (Right to Information Act, 2005) request draft
    for an overdue civic complaint. Must be reviewed and submitted manually by the user.
    """
    overdue = compute_overdue_info(complaint)
    cid = complaint.get("complaintId", "N/A")
    created_at = complaint.get("createdAt", "N/A")
    description = complaint.get("description", "N/A")
    lat = complaint.get("latitude", "N/A")
    lng = complaint.get("longitude", "N/A")
    address = complaint.get("address") or f"GPS ({lat}, {lng})"
    status = complaint.get("status", "N/A")
    deadline = complaint.get("deadline") or "Not Assigned"
    category = complaint.get("category", "Civic Infrastructure")
    severity = complaint.get("severity", "N/A")
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    draft_text = f"""APPLICATION UNDER SECTION 6(1) OF THE RIGHT TO INFORMATION ACT, 2005
======================================================================
Date: {today_str}

To,
The Public Information Officer (PIO),
Office of the Municipal Commissioner / Concerned Ward Engineering Department,
Municipal Corporation

Subject: Request for status, action taken report, and reasons for delay regarding overdue civic complaint ID {cid}

Sir/Madam,

I, {applicant_name}, a citizen of India, respectfully request the following information under the Right to Information Act, 2005 regarding an unresolved civic infrastructure grievance logged on the Community Hero Civic Platform:

1. COMPLAINT DETAILS:
   - Complaint ID       : {cid}
   - Complaint Date     : {created_at}
   - Category / Severity: {category} ({severity})
   - Issue Description  : {description}
   - Location           : {address} (Latitude: {lat}, Longitude: {lng})
   - Current Status     : {status}
   - Assigned SLA Deadline: {deadline}
   - Overdue Duration   : {overdue['overdueDays']} day(s) ({overdue['overdueHours']} hours past deadline)

2. INFORMATION REQUESTED FROM THE CONCERNED AUTHORITY:
   a) Certified copy of the daily progress / action taken report (ATR) on Complaint ID {cid} from {created_at} till date.
   b) Name and designation of the municipal officer / field engineer responsible for executing and supervising the repair work.
   c) Specific administrative or technical reasons for failing to resolve the complaint within the stipulated deadline of {deadline}.
   d) Details of funds sanctioned/allocated for this repair work and the revised binding timeline for completion.
   e) Copy of any departmental inspection notes or contractor work orders linked to {cid}.

3. DECLARATION:
   I state that the information sought does not fall within the exemptions under Section 8 or 9 of the RTI Act, 2005 and pertains to public safety and civic infrastructure. Please provide the requested information within 30 days as mandated under Section 7(1) of the Act.

Yours faithfully,

Signature / Name : {applicant_name}
Platform Reference: Community Hero Ticket {cid}

----------------------------------------------------------------------
IMPORTANT NOTICE: This is an auto-generated draft for citizen/authority
review. Community Hero does NOT automatically file RTI applications.
Please verify all details, attach applicable RTI fee, and submit
manually via your State/Central RTI portal or registered post.
"""

    return {
        "complaintId": cid,
        "isOverdue": overdue["isOverdue"],
        "overdueDays": overdue["overdueDays"],
        "autoSubmitted": False,
        "manualSubmissionNotice": "Review all fields carefully and submit manually via your official RTI portal or PIO office.",
        "fields": {
            "complaintId": cid,
            "complaintDate": created_at,
            "issueDescription": description,
            "location": f"{address} ({lat}, {lng})",
            "currentStatus": status,
            "deadline": deadline,
        },
        "draftText": draft_text,
    }

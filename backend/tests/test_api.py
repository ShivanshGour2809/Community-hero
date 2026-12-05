"""
End-to-End Backend & Security Test Suite for Community Hero
Uses an isolated temporary SQLite database so test runs leave the workspace DB clean.
"""
import io
import os
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

# Point config/local_db to a temporary SQLite database before importing app
BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

import config  # noqa: E402
_TMP_DIR = tempfile.TemporaryDirectory()
config.DB_PATH = Path(_TMP_DIR.name) / "test_store.db"
config.UPLOAD_DIR = Path(_TMP_DIR.name) / "uploads"
config.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

from services import local_db  # noqa: E402
local_db.DB_PATH = config.DB_PATH

from fastapi.testclient import TestClient  # noqa: E402
import app as main_app  # noqa: E402

main_app.UPLOAD_DIR = config.UPLOAD_DIR
main_app.db = local_db  # Isolate unit tests from live Cloud Firestore


def make_png_bytes() -> bytes:
    from PIL import Image
    buf = io.BytesIO()
    img = Image.new("RGB", (64, 64), color=(37, 99, 235))
    img.save(buf, format="PNG")
    return buf.getvalue()


class CommunityHeroE2ETests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        local_db.init_db()
        cls.client = TestClient(main_app.app)

    def test_01_static_pages_served(self):
        for path in ["/", "/auth.html", "/citizen.html", "/authority.html", "/track.html"]:
            res = self.client.get(path)
            self.assertEqual(res.status_code, 200, f"Failed serving {path}")

    def test_02_auth_rbac_and_full_civic_workflow(self):
        # 1. Citizen A registers
        reg_a = self.client.post("/api/auth/register", json={
            "name": "Aarav Verma",
            "email": "aarav@example.com",
            "mobile": "9876543210",
            "password": "Password123",
        })
        self.assertEqual(reg_a.status_code, 200)
        token_a = reg_a.json()["token"]
        self.assertEqual(reg_a.json()["user"]["role"], "citizen")

        # Citizen B registers (for duplicate report + data isolation check)
        reg_b = self.client.post("/api/auth/register", json={
            "name": "Meera Nair",
            "email": "meera@example.com",
            "mobile": "9876543211",
            "password": "Password123",
        })
        self.assertEqual(reg_b.status_code, 200)
        token_b = reg_b.json()["token"]

        # Authority logs in
        auth_login = self.client.post("/api/auth/login", json={
            "email": "authority@communityhero.gov.in",
            "password": "Authority@123",
        })
        self.assertEqual(auth_login.status_code, 200)
        token_auth = auth_login.json()["token"]

        # Worker 1 logs in
        worker_login = self.client.post("/api/auth/login", json={
            "email": "worker1@communityhero.gov.in",
            "password": "Worker@123",
        })
        self.assertEqual(worker_login.status_code, 200)
        token_worker = worker_login.json()["token"]

        # 2. Upload validation: reject non-image, reject spoofed image header, accept valid PNG
        bad_up = self.client.post(
            "/api/upload",
            headers={"Authorization": f"Bearer {token_a}"},
            files={"file": ("evil.txt", b"hello", "text/plain")},
        )
        self.assertEqual(bad_up.status_code, 400)

        spoof_up = self.client.post(
            "/api/upload",
            headers={"Authorization": f"Bearer {token_a}"},
            files={"file": ("fake.png", b"<script>alert(1)</script>" * 10, "image/png")},
        )
        self.assertEqual(spoof_up.status_code, 400)

        png_bytes = make_png_bytes()
        good_up = self.client.post(
            "/api/upload",
            headers={"Authorization": f"Bearer {token_a}"},
            files={"file": ("pothole.png", png_bytes, "image/png")},
        )
        self.assertEqual(good_up.status_code, 200)
        img_url = good_up.json()["imageUrl"]

        # 3. AI Complaint Analysis endpoint returns structured advisory schema
        ai_res = self.client.post(
            "/api/ai/analyze-complaint",
            headers={"Authorization": f"Bearer {token_a}"},
            data={"description": "Deep dangerous pothole near Sector 14 bus stop causing accidents"},
            files={"image": ("pothole.png", png_bytes, "image/png")},
        )
        self.assertEqual(ai_res.status_code, 200)
        analysis = ai_res.json()["analysis"]
        self.assertIn("suggestedCategory", analysis)
        self.assertIn("severity", analysis)
        self.assertTrue(analysis["isPreliminarySuggestion"])

        # 4. Citizen A submits master complaint
        c1_res = self.client.post(
            "/api/complaints",
            headers={"Authorization": f"Bearer {token_a}"},
            json={
                "description": "Deep dangerous pothole near Sector 14 bus stop causing traffic jams and two-wheeler skids.",
                "category": "Roads",
                "latitude": 28.61390,
                "longitude": 77.20900,
                "address": "Sector 14 Bus Stop",
                "imageUrl": img_url,
                "aiAnalysis": analysis,
            },
        )
        self.assertEqual(c1_res.status_code, 200)
        master_id = c1_res.json()["complaint"]["complaintId"]
        self.assertFalse(c1_res.json()["duplicateReport"]["isDuplicateDetected"])

        # 5. Citizen A cannot access authority endpoint or Citizen B cannot read Citizen A's private detail
        self.assertEqual(
            self.client.get("/api/auth/workers", headers={"Authorization": f"Bearer {token_a}"}).status_code,
            403,
        )
        self.assertEqual(
            self.client.get(f"/api/complaints/{master_id}", headers={"Authorization": f"Bearer {token_b}"}).status_code,
            403,
        )
        self.assertEqual(
            self.client.patch(
                f"/api/complaints/{master_id}/authority-update",
                headers={"Authorization": f"Bearer {token_a}"},
                json={"status": "Resolved"},
            ).status_code,
            403,
        )

        # 6. Scikit-Learn Duplicate Detection: Citizen B submits identical report ~25m away
        c2_res = self.client.post(
            "/api/complaints",
            headers={"Authorization": f"Bearer {token_b}"},
            json={
                "description": "Deep dangerous pothole near Sector 14 bus stop causing two-wheeler skids and traffic.",
                "category": "Roads",
                "latitude": 28.61405,
                "longitude": 77.20912,
                "address": "Sector 14 Bus Stop",
                "imageUrl": img_url,
            },
        )
        self.assertEqual(c2_res.status_code, 200)
        dup_info = c2_res.json()["duplicateReport"]
        self.assertTrue(dup_info["isDuplicateDetected"])
        self.assertEqual(dup_info["masterTicketId"], master_id)
        self.assertEqual(dup_info["associatedReportCount"], 2)
        self.assertEqual(dup_info["message"], "This issue has already been reported by other citizens.")

        # 7. Authority assigns worker & sets past SLA deadline to test overdue monitoring + notifications
        past_deadline = (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
        upd_res = self.client.patch(
            f"/api/complaints/{master_id}/authority-update",
            headers={"Authorization": f"Bearer {token_auth}"},
            json={
                "status": "Assigned",
                "severity": "Critical",
                "assignedWorkerId": "worker-field-01",
                "deadline": past_deadline,
                "note": "Dispatched road repair crew.",
            },
        )
        self.assertEqual(upd_res.status_code, 200)
        self.assertEqual(upd_res.json()["complaint"]["status"], "Assigned")
        self.assertEqual(upd_res.json()["complaint"]["severity"], "Critical")

        # 8. SLA Overdue scan & RTI draft generation
        sla_res = self.client.post("/api/sla/scan-overdue", headers={"Authorization": f"Bearer {token_auth}"})
        self.assertEqual(sla_res.status_code, 200)
        self.assertGreaterEqual(sla_res.json()["overdueCount"], 1)

        rti_res = self.client.post(f"/api/rti/draft/{master_id}", headers={"Authorization": f"Bearer {token_a}"})
        self.assertEqual(rti_res.status_code, 200)
        rti = rti_res.json()
        self.assertTrue(rti["isOverdue"])
        self.assertFalse(rti["autoSubmitted"])
        self.assertIn(master_id, rti["draftText"])
        self.assertIn("RIGHT TO INFORMATION ACT, 2005", rti["draftText"])

        # 9. Worker uploads after-repair photo -> AI runs -> complaint stays In Progress until Authority approves!
        rep_sub = self.client.post(
            f"/api/repairs/{master_id}/submit",
            headers={"Authorization": f"Bearer {token_worker}"},
            data={"workerNote": "Filled pothole with hot-mix asphalt."},
            files={"afterImage": ("after.png", png_bytes, "image/png")},
        )
        self.assertEqual(rep_sub.status_code, 200)
        evidence_id = rep_sub.json()["evidence"]["evidenceId"]
        self.assertFalse(rep_sub.json()["evidence"]["aiVerification"]["autoResolveAllowed"])

        # Confirm complaint was NOT auto-marked Resolved
        mid_check = self.client.get(f"/api/complaints/{master_id}", headers={"Authorization": f"Bearer {token_auth}"}).json()
        self.assertEqual(mid_check["complaint"]["status"], "In Progress")

        # Authority approves repair -> marks Resolved & notifies Citizen A
        dec_res = self.client.post(
            f"/api/repairs/{evidence_id}/decision",
            headers={"Authorization": f"Bearer {token_auth}"},
            json={"decision": "Approved - Resolved", "note": "Verified smooth asphalt finish."},
        )
        self.assertEqual(dec_res.status_code, 200)
        self.assertEqual(dec_res.json()["complaint"]["status"], "Resolved")

        # Check Citizen A notifications & public stats
        notifs = self.client.get("/api/notifications", headers={"Authorization": f"Bearer {token_a}"}).json()["notifications"]
        self.assertGreaterEqual(len(notifs), 3)

        stats = self.client.get("/api/stats/public").json()
        self.assertEqual(stats["totalComplaints"], 2)
        self.assertEqual(stats["resolvedIssues"], 1)
        self.assertEqual(stats["activeComplaints"], 1)

    def test_03_whatsapp_placeholder_status_and_webhook_parser(self):
        status = self.client.get("/api/whatsapp/status").json()
        self.assertFalse(status["configured"])

        verify_fail = self.client.get("/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=123")
        self.assertEqual(verify_fail.status_code, 403)

        verify_ok = self.client.get("/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=community_hero_verify_token&hub.challenge=98765")
        self.assertEqual(verify_ok.status_code, 200)
        self.assertEqual(verify_ok.text, "98765")

        parsed = self.client.post("/api/whatsapp/webhook", json={
            "entry": [{
                "changes": [{
                    "value": {
                        "contacts": [{"profile": {"name": "Test User"}}],
                        "messages": [
                            {"from": "919999999999", "type": "image", "image": {"id": "media-1", "caption": "Broken streetlight"}}
                        ],
                    }
                }]
            }]
        })
        self.assertEqual(parsed.status_code, 200)
        self.assertEqual(parsed.json()["parsedCount"], 1)
        self.assertFalse(parsed.json()["liveDeliveryActive"])

    def test_04_contact_support_and_feedback_endpoints(self):
        # Unauthenticated citizen can submit Contact & Support requests
        bad_contact = self.client.post("/api/contact", json={
            "name": "A",
            "email": "not-an-email",
            "subject": "Hi",
            "message": "Short",
        })
        self.assertEqual(bad_contact.status_code, 422)

        contact_res = self.client.post("/api/contact", json={
            "name": "Rohan Deshmukh",
            "email": "rohan@example.com",
            "subject": "Ward boundary clarification",
            "message": "Can we link our neighborhood RWA reports to Ward 14?",
            "category": "contact",
        })
        self.assertEqual(contact_res.status_code, 200)
        submission = contact_res.json()["submission"]
        self.assertEqual(submission["category"], "contact")
        self.assertEqual(submission["status"], "received")

        support_res = self.client.post("/api/contact", json={
            "name": "Priya Kulkarni",
            "email": "priya@example.com",
            "subject": "Location permission prompt issue",
            "message": "GPS pin took 20 seconds on indoor Wi-Fi; sharing device info.",
            "category": "support",
        })
        self.assertEqual(support_res.status_code, 200)
        self.assertEqual(support_res.json()["submission"]["category"], "support")

        # Citizen cannot list all submissions; Authority can
        cit_login = self.client.post("/api/auth/login", json={
            "email": "aarav@example.com",
            "password": "Password123",
        })
        cit_token = cit_login.json()["token"]
        forbidden_list = self.client.get("/api/contact", headers={"Authorization": f"Bearer {cit_token}"})
        self.assertEqual(forbidden_list.status_code, 403)

        auth_login = self.client.post("/api/auth/login", json={
            "email": "authority@communityhero.gov.in",
            "password": "Authority@123",
        })
        auth_token = auth_login.json()["token"]
        list_res = self.client.get("/api/contact", headers={"Authorization": f"Bearer {auth_token}"})
        self.assertEqual(list_res.status_code, 200)
        self.assertGreaterEqual(len(list_res.json()["submissions"]), 2)

        # Feedback endpoint validation & creation
        bad_fb = self.client.post("/api/feedback", json={
            "rating": 6,
            "category": "Usability",
            "message": "Great platform overall",
        })
        self.assertEqual(bad_fb.status_code, 422)

        ok_fb = self.client.post("/api/feedback", json={
            "rating": 5,
            "category": "Multilingual Support",
            "message": "Marathi and Hindi labels made reporting super quick.",
            "email": "priya@example.com",
        })
        self.assertEqual(ok_fb.status_code, 200)
        self.assertEqual(ok_fb.json()["feedback"]["rating"], 5)

    def test_05_support_chat_endpoint_with_n8n_stub(self):
        from unittest.mock import patch, AsyncMock
        mock_res = {
            "reply": "Open Track Ticket and enter your Complaint ID to inspect progress.",
            "source": "n8n-workflow",
            "n8nTriggered": True,
            "n8nReceiptId": "msg-test-1",
            "timestamp": "2026-12-05T07:05:00+00:00",
        }
        with patch("app.n8n_chat_service.handle_support_chat", new=AsyncMock(return_value=mock_res)):
            res = self.client.post("/api/support/chat", json={
                "message": "How do I track my complaint?",
                "sessionId": "test-session",
                "language": "en",
            })
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()["n8nTriggered"])
        self.assertIn("Complaint ID", res.json()["reply"])


if __name__ == "__main__":
    unittest.main()

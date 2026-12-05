"""
WhatsApp Business Cloud API Integration Architecture
Provides:
- Meta Webhook verification endpoint (GET)
- Incoming complaint message parser (POST: photograph media ID, description text, GPS location pin)
- Clear placeholder / credential check so the app NEVER pretends WhatsApp is active without Meta credentials.
"""
from typing import Optional
from config import WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_VERIFY_TOKEN


def get_whatsapp_architecture_status() -> dict:
    """Return honest configuration state and architecture metadata for WhatsApp reporting."""
    is_ready = bool(WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID)
    return {
        "configured": is_ready,
        "statusLabel": "Connected (Meta Cloud API)" if is_ready else "Integration Placeholder — Credentials Not Configured",
        "disclaimer": (
            "WhatsApp Business Cloud API is ready."
            if is_ready
            else "Meta WhatsApp Business API credentials (WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID) are not configured. "
                 "Live WhatsApp delivery is disabled; you can inspect the webhook architecture and test payload parsing below."
        ),
        "supportedInputs": [
            "Image attachment (downloaded securely via Meta Graph Media API)",
            "Text caption / short problem description",
            "WhatsApp native Location Pin (latitude & longitude)",
        ],
        "webhookPath": "/api/whatsapp/webhook",
        "requiredEnvVars": [
            "WHATSAPP_ACCESS_TOKEN",
            "WHATSAPP_PHONE_NUMBER_ID",
            "WHATSAPP_VERIFY_TOKEN",
        ],
    }


def parse_whatsapp_webhook_payload(payload: dict) -> dict:
    """
    Extract normalized civic complaint fields from a standard Meta WhatsApp Business Cloud API webhook payload.
    """
    entries = payload.get("entry", [])
    extracted = []

    for entry in entries:
        for change in entry.get("changes", []):
            value = change.get("value", {})
            messages = value.get("messages", [])
            contacts = value.get("contacts", [])
            sender_name = contacts[0].get("profile", {}).get("name", "WhatsApp Citizen") if contacts else "WhatsApp Citizen"

            for msg in messages:
                msg_type = msg.get("type")
                sender_phone = msg.get("from", "unknown")
                item = {
                    "senderPhone": sender_phone,
                    "senderName": sender_name,
                    "messageType": msg_type,
                    "description": None,
                    "mediaId": None,
                    "latitude": None,
                    "longitude": None,
                }
                if msg_type == "text":
                    item["description"] = msg.get("text", {}).get("body", "")
                elif msg_type == "image":
                    img = msg.get("image", {})
                    item["mediaId"] = img.get("id")
                    item["description"] = img.get("caption", "")
                elif msg_type == "location":
                    loc = msg.get("location", {})
                    item["latitude"] = loc.get("latitude")
                    item["longitude"] = loc.get("longitude")
                    item["description"] = loc.get("name") or loc.get("address") or "Location shared via WhatsApp"
                extracted.append(item)

    return {
        "parsedCount": len(extracted),
        "messages": extracted,
        "liveDeliveryActive": bool(WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID),
        "note": (
            "Parsed successfully via Meta WhatsApp Cloud API schema."
            if extracted
            else "No valid WhatsApp messages found in payload."
        ),
    }


def verify_webhook_challenge(mode: Optional[str], token: Optional[str], challenge: Optional[str]):
    """Validate Meta Webhook subscription handshake."""
    if mode == "subscribe" and token == WHATSAPP_VERIFY_TOKEN and challenge:
        return True, challenge
    return False, None

# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Stack

- **Frontend / Cross-Platform App:** React Native, Expo, TypeScript, Expo Router, React Native Web (Android, iOS, Web)
- **Internationalization:** i18next + react-i18next (English default, Hindi, Hinglish, Marathi, Gujarati)
- **Backend API:** Python FastAPI (`backend/app.py`), Scikit-Learn (`duplicate_detector.py`), Google Gemini Flash (`gemini_service.py`), SLA/RTI (`sla_rti_service.py`), WhatsApp Business Webhook (`whatsapp_service.py`)
- **Cloud & Persistence:** Firebase Authentication (Email/Password), Cloud Firestore (`users`, `complaints`, `notifications`, `statusHistory`, `repairEvidence`, plus `contactSubmissions` / `feedbackSubmissions`), Pillow-verified image uploads (Firebase Storage ready when billing/bucket enabled; local/server fallback active on Spark plan)
- **Legacy Static Website:** Preserved in `frontend/` during migration

## Users

- **Citizens:** Residents reporting neighbourhood infrastructure issues (roads, garbage, streetlights, water, drainage, other), tracking resolution timelines, viewing nearby civic maps, receiving notifications, and generating manual RTI drafts for overdue complaints.
- **Municipal Authorities / Administrators:** City officers triaging complaints, verifying AI-suggested categories and severity, reviewing uncertain duplicate clusters, assigning field workers, setting SLA deadlines, monitoring overdue escalations, auditing before/after repair evidence, and inspecting analytics.
- **Field Workers / Engineers:** Municipal staff viewing assigned complaints and submitting after-repair photographs for Gemini Flash verification and final authority review.

## Product Purpose

Community Hero is an AI-powered hyperlocal civic complaint management platform that turns citizen street reports into tracked, accountable municipal repairs across mobile (Android/iOS) and web.

## Positioning

Combines multimodal Gemini Flash civic triage and before/after repair verification with Python Scikit-Learn TF-IDF + Haversine geographic duplicate clustering (linking duplicate reports to a Master Ticket without erasing individual citizen voices) and SLA breach monitoring with manual RTI Act 2005 escalation drafts.

## Operating Context

- **Mobile Field Use:** Citizens capture live photos and GPS coordinates outdoors on Android/iOS; field workers upload after-repair evidence from repair sites.
- **Desktop Municipal Console:** Authorities review queues, charts, maps, duplicate clusters, repair verifications, and SLA breaches on wider web screens.
- **Multilingual Communities:** Interface and workflows operate across English, Hindi (Devanagari typography), Hinglish, Marathi, and Gujarati, persisting language selection across logins and restarts.

## Capabilities and Constraints

- **Preserved Backend:** Must preserve all existing FastAPI endpoints, Firebase Auth & Firestore persistence, Gemini AI integration, Scikit-Learn duplicate detection, and RBAC without breaking existing APIs.
- **AI Guardrails:** Gemini AI category/severity predictions and repair verification verdicts are advisory only — never auto-resolve complaints or auto-merge uncertain duplicate matches without human authority approval, and never auto-file RTIs.
- **Security:** Never expose `GEMINI_API_KEY` or service account secrets in frontend/mobile code; never store plaintext passwords; validate image uploads; enforce RBAC on protected endpoints.
- **Undecided / Placeholder Details (Do Not Fabricate):** Official office address, support email, contact phone number, social handles, and founder profiles/photos/bios must use centralized editable placeholders (`[Official Office Address]`, `[Official Support Email]`, `[Official Contact Number]`, etc.). Legal pages (Terms & Conditions, Privacy Policy) must be marked as requiring legal review.

## Brand Commitments

- **Name:** Community Hero
- **Logo Concept:** Unified civic emblem combining community people/helping hands, a hyperlocal location pin, and civic infrastructure geometry in a modern, trustworthy startup identity (light and dark variations, SVG + PNG assets for app icon, splash, favicon, and navbar).
- **Visual Direction:** Clean, high-craft funded-GovTech startup aesthetic (inspired by Linear, Stripe, Airbnb, Notion, modern GovTech — zero emoji icons, zero excessive gradients, zero fake stats/testimonials).

## Evidence on Hand

- Live FastAPI backend (`backend/app.py`), Firebase project `community-hero-5babe` (Auth + Firestore live), Gemini Flash API (`gemini-3.5-flash`), Scikit-Learn duplicate detection, automated backend test suite (`backend/tests/test_api.py`), and preserved web frontend (`frontend/`).
- No fabricated metrics, testimonials, founder bios, or office addresses exist; all statistics on Home/Dashboards read live from the backend/Firestore database.

## Product Principles

1. **Human-Accountable AI:** AI assists triage, clustering, and repair auditing, while municipal authorities own every final decision.
2. **Preserve Every Citizen Voice:** Duplicate reports cluster under a Master Ticket to show urgency without discarding individual citizen submissions.
3. **Accessible Across Devices & Languages:** Consistent civic clarity on Android, iOS, and Web in English, Hindi, Hinglish, Marathi, and Gujarati.
4. **Honest & Verifiable State:** Never display fake statistics, unverified legal claims, or unconfigured integrations as active.

## Accessibility & Inclusion

- WCAG AA contrast ratios across light and dark modes, ≥44pt/48dp touch targets on native controls, screen-reader labels, Dynamic Type / font scaling support, and proper Devanagari / Gujarati script rendering.

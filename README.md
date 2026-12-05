# Community Hero — Hyperlocal Problem Solver

An AI-powered hyperlocal civic complaint management platform built with **HTML5 / CSS3 / Modular JavaScript**, **Python FastAPI**, **Scikit-Learn**, **Google Gemini Flash API**, **Leaflet + OpenStreetMap**, and **Firebase (Auth, Firestore, Cloud Storage)**.

---

## Folder Structure

```text
├── .env.example                 # Server-side secrets template (Gemini, Firebase Admin, WhatsApp)
├── firestore.rules              # Production Firestore RBAC security rules
├── storage.rules                # Firebase Cloud Storage image upload rules
├── README.md                    # Setup, architecture & demo guide
├── backend/
│   ├── app.py                   # FastAPI application + static frontend server
│   ├── config.py                # Environment & integration readiness checks
│   ├── requirements.txt         # Python dependencies
│   ├── services/
│   │   ├── gemini_service.py    # Gemini Flash multimodal triage & repair verification
│   │   ├── duplicate_detector.py# Scikit-Learn TF-IDF + cosine similarity + Haversine GPS
│   │   ├── sla_rti_service.py   # Overdue SLA alerts & manual RTI draft generator
│   │   ├── whatsapp_service.py  # Meta WhatsApp Business Cloud API webhook architecture
│   │   ├── firebase_service.py  # Optional Firebase Admin ID token verification
│   │   └── local_db.py          # SQLite local mirror (5 Firestore-equivalent collections)
│   └── tests/
│       └── test_api.py          # Automated end-to-end test suite
└── frontend/
    ├── index.html               # Landing page (live stats, how it works, categories, impact)
    ├── auth.html                # Citizen & Authority/Worker login & registration
    ├── citizen.html             # Citizen dashboard (report, AI triage, timeline, alerts, map, RTI)
    ├── authority.html           # Municipal Authority & Worker console (KPIs, Chart.js, duplicates, repair audit, SLA/RTI, WhatsApp)
    ├── track.html               # Public complaint tracker & interactive city map
    ├── css/styles.css           # Linear/Stripe/Airbnb-inspired design system + dark mode
    └── js/
        ├── firebase-config.js   # Firebase Web SDK config template
        ├── api-client.js        # REST API wrapper
        ├── data-service.js      # Dual-mode data layer (Firebase Web SDK / Local SQLite Mirror)
        ├── map-utils.js         # Leaflet + OpenStreetMap helper
        ├── ui-utils.js          # Theme toggle, XSS escaping, badges, toasts
        ├── landing.js
        ├── auth.js
        ├── citizen.js
        ├── authority.js
        └── track.js
```

---

## Quick Start (Local Demo & Development)

1. **Create `.env` from `.env.example`** (optional for local mode; required for live Gemini Flash):
   ```bash
   cp .env.example .env
   ```
   Add your `GEMINI_API_KEY` from Google AI Studio if you want live multimodal image+text analysis.

2. **Start the Unified Server**:
   ```bash
   cd backend
   .venv/bin/uvicorn app:app --host 127.0.0.1 --port 8000 --reload
   ```
   Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in your browser.

3. **Run Automated Tests**:
   ```bash
   backend/.venv/bin/python -m pytest backend/tests/test_api.py -v
   ```
   *(Or `backend/.venv/bin/python -m unittest discover -s backend/tests -v`)*

---

## Demo Accounts (Pre-seeded in Local Mode)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Municipal Authority (Admin)** | `authority@communityhero.gov.in` | `Authority@123` |
| **Field Engineer 1 (Worker)** | `worker1@communityhero.gov.in` | `Worker@123` |
| **Field Engineer 2 (Worker)** | `worker2@communityhero.gov.in` | `Worker@123` |
| **Citizen** | Register any new account via **Sign Up** | — |

---

## Connecting Live External Credentials

1. **Google Gemini Flash API**:
   - Set `GEMINI_API_KEY` in `.env`. Keys stay strictly on the Python server and are never exposed to frontend JavaScript.
2. **Firebase (Auth, Firestore, Storage)**:
   - Fill `firebaseConfig` in `frontend/js/firebase-config.js`.
   - Download your Service Account JSON and set `FIREBASE_SERVICE_ACCOUNT_PATH` in `.env` (and uncomment `firebase-admin` in `backend/requirements.txt`).
   - Deploy `firestore.rules` and `storage.rules` using the Firebase CLI.
3. **WhatsApp Business Cloud API**:
   - Set `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and `WHATSAPP_VERIFY_TOKEN` in `.env`, then configure Meta Webhook to point to `/api/whatsapp/webhook`.

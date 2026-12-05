# Community Hero — Cross-Platform App & Web Platform (React Native + Expo)

Cross-platform React Native, Expo, TypeScript, and Expo Router implementation of **Community Hero**, targeting Android, iOS, and Web while connecting cleanly to the preserved Python FastAPI backend (`../backend/`) and Firebase project (`community-hero-5babe`).

## 1. Architecture Overview

- **Expo Router (`app/`):**
  - `app/_layout.tsx` & `app/+html.tsx`: Root providers (`SafeAreaProvider`, `I18nextProvider`, `ThemeProvider`, `AuthProvider`) and SDK 58 SSR document context (`headNodes` / `bodyNodes`).
  - `app/(tabs)/`: Bottom tab navigation on native iOS/Android (`Home`, `Map`, `Report`, `Dashboard`, `Settings`) and responsive startup web header + footer shell (`AppShell`) on Web.
  - Dedicated pages: `/auth`, `/onboarding`, `/citizen`, `/authority`, `/worker`, `/track`, `/notifications`, `/about`, `/founders`, `/contact`, `/support`, `/faq`, `/help`, `/feedback`, `/accessibility`, `/privacy-settings`, `/terms`, `/privacy`.
- **Shared Core (`src/`):**
  - `src/config/organization.ts`: **Single source of truth** for all editable placeholders (`[Official Office Address]`, `[Official Support Email]`, `[Official Contact Number]`, and Founder profiles).
  - `src/config/firebase.ts`: Firebase JS SDK initialization with native AsyncStorage persistence on iOS/Android and web persistence in browser. Reads public client config from `EXPO_PUBLIC_FIREBASE_*` and `EXPO_PUBLIC_API_URL`.
  - `src/services/apiClient.ts` & `src/services/civicService.ts`: Preserves every FastAPI endpoint (Auth, Complaints, Image Upload, Gemini Flash AI triage, Scikit-Learn Duplicate Check & Authority Review, Repair Verification, SLA Scan, RTI Act 2005 Drafts, Notifications, WhatsApp Status, Contact/Support, Feedback).
  - `src/i18n/`: `i18next` + `react-i18next` with AsyncStorage persistence across 5 languages: English (`en`, default), Hindi (`hi`), Hinglish (`hinglish`), Marathi (`mr`), and Gujarati (`gu`).
  - `src/components/CivicMap.{web,native}.tsx`: Leaflet + OpenStreetMap interactive issue map & GPS pin selector across Web (`iframe`) and iOS/Android (`react-native-webview`).

## 2. Environment Variables

Copy `.env.example` to `.env` before running or exporting:

```bash
cp .env.example .env
```

Variables (public client config only — **never** place `GEMINI_API_KEY` or Firebase service account credentials here):
- `EXPO_PUBLIC_API_URL` (default local dev: `http://127.0.0.1:8000`)
- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`
- `EXPO_PUBLIC_USE_FIREBASE_STORAGE` (`false` on Firebase Spark free plan; uses FastAPI Pillow-verified `/api/upload` fallback)

## 3. Running Locally

### Start the FastAPI Backend (`../backend/`)
```bash
cd ../backend
.venv/bin/uvicorn app:app --host 127.0.0.1 --port 8000
```

### Start Expo Web / Mobile Development Server
```bash
cd expo-app
npm run web      # Opens Web dev server
npm run ios      # Opens iOS Simulator (requires Xcode on macOS)
npm run android  # Opens Android Emulator or Expo Go device
```

## 4. Production Builds & Deployment

- **Web Static Export:**
  ```bash
  cd expo-app
  npm run export:web
  # Outputs static bundle to ./dist (serve with `npx serve dist` or deploy to Firebase Hosting / Vercel / Netlify)
  ```
- **Android & iOS (EAS Build):**
  ```bash
  npx eas-cli build --platform android
  npx eas-cli build --platform ios
  ```

## 5. Verification Scripts

```bash
cd expo-app
npm run typecheck    # Runs tsc --noEmit
npm run verify:i18n  # Verifies 100% key parity across en, hi, hinglish, mr, gu
```

## 6. Pre-Launch Checklist (Placeholders & Legal Review)

Before releasing publicly, update:
1. All bracketed placeholders (`[Official Office Address]`, `[Official Support Email]`, `[Official Contact Number]`, Founders profiles & photos) in `src/config/organization.ts`.
2. Custom legal review of `/terms` (`app/terms.tsx`) and `/privacy` (`app/privacy.tsx`).
3. Set `EXPO_PUBLIC_API_URL` to your deployed HTTPS FastAPI backend URL.

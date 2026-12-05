/**
 * Community Hero - Firebase Web SDK Configuration (community-hero-5babe)
 * ------------------------------------------------------------
 * Your Firebase Web App configuration is saved below.
 *
 * IMPORTANT: Before setting `USE_FIREBASE_CLIENT_SDK = true`:
 * 1. In Firebase Console -> Build -> Authentication -> Get started -> Enable Email/Password.
 * 2. In Firebase Console -> Build -> Firestore Database -> Create database.
 * 3. In Firebase Console -> Build -> Storage -> Get started.
 * 4. Deploy `firestore.rules` and `storage.rules` from the project root.
 *
 * While `USE_FIREBASE_CLIENT_SDK = false`, Community Hero uses the local
 * persistent SQLite mirror so all demo logins & features work immediately.
 */
export const USE_FIREBASE_CLIENT_SDK = true;
export const USE_FIREBASE_STORAGE = false; // Firebase Storage bucket requires Blaze billing; backend /api/upload handles authenticated image uploads on Spark plan

export const firebaseConfig = {
  apiKey: "AIzaSyDaTni624gztVFfCtKDxDWkqdUNsN5lGVo",
  authDomain: "community-hero-5babe.firebaseapp.com",
  projectId: "community-hero-5babe",
  storageBucket: "community-hero-5babe.firebasestorage.app",
  messagingSenderId: "289482303543",
  appId: "1:289482303543:web:f1e8864cd8cbfda49d37b2",
  measurementId: "G-MTHF8N44ZX",
};

export function isFirebaseConfigured() {
  return (
    USE_FIREBASE_CLIENT_SDK &&
    Boolean(firebaseConfig.apiKey) &&
    !firebaseConfig.apiKey.startsWith("YOUR_") &&
    !firebaseConfig.projectId.startsWith("YOUR_")
  );
}

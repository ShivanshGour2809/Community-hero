/**
 * Unified Data & Authentication Service
 * - Uses live Firebase Web SDK (Auth, Firestore, Cloud Storage) when `firebase-config.js` is populated.
 * - Uses the Backend SQLite Mirror (`local_store.db`) with exact Firestore schema parity when
 *   Firebase credentials are not yet configured, so every feature runs & persists end-to-end.
 */
import { apiRequest, setTokenProvider } from "./api-client.js";
import { firebaseConfig, isFirebaseConfigured, USE_FIREBASE_STORAGE } from "./firebase-config.js";

let fbInitialized = false;
let fbAuth = null;
let fbDb = null;
let fbStorage = null;
let fbMod = {};

function mapFirebaseError(err) {
  const code = err?.code || "";
  const map = {
    "auth/operation-not-allowed":
      "Firebase Email/Password sign-in is disabled in Firebase Console (Authentication -> Sign-in method -> Email/Password -> Enable & Save).",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/invalid-credential": "Invalid email or password.",
    "auth/wrong-password": "Invalid email or password.",
    "auth/user-not-found": "No account found with this email.",
    "auth/too-many-requests": "Too many failed attempts. Please wait a moment and try again.",
    "storage/unauthorized": "Permission denied by Firebase Storage security rules.",
    "storage/unauthenticated": "Please sign in before uploading an image.",
  };
  return new Error(map[code] || err?.message || "Firebase operation failed.");
}

async function ensureFirebase() {
  if (!isFirebaseConfigured()) return false;
  if (fbInitialized) return true;

  const [appPkg, authPkg, fsPkg, stPkg] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js"),
  ]);

  const app = appPkg.getApps().length ? appPkg.getApp() : appPkg.initializeApp(firebaseConfig);
  fbAuth = authPkg.getAuth(app);
  if (typeof fbAuth.authStateReady === "function") {
    await fbAuth.authStateReady();
  }
  fbDb = fsPkg.getFirestore(app);
  fbStorage = stPkg.getStorage(app);
  fbMod = { ...authPkg, ...fsPkg, ...stPkg };

  setTokenProvider(async () => {
    if (fbAuth?.currentUser) {
      const fresh = await fbAuth.currentUser.getIdToken();
      localStorage.setItem("ch_token", fresh);
      return fresh;
    }
    return localStorage.getItem("ch_token") || "";
  });

  fbInitialized = true;
  return true;
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem("ch_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(user, token) {
  localStorage.setItem("ch_user", JSON.stringify(user));
  if (token) localStorage.setItem("ch_token", token);
}

export async function clearSession() {
  localStorage.removeItem("ch_user");
  localStorage.removeItem("ch_token");
  if (await ensureFirebase() && fbAuth?.currentUser) {
    await fbMod.signOut(fbAuth);
  }
}

export async function refreshCurrentUser() {
  if (await ensureFirebase()) {
    if (fbAuth?.currentUser) {
      try {
        const token = await fbAuth.currentUser.getIdToken();
        localStorage.setItem("ch_token", token);
        const res = await apiRequest("/api/auth/me", { token });
        saveSession(res.user, token);
        return res.user;
      } catch {
        // Fallback to direct Firestore read if backend is unreachable
        try {
          const snap = await fbMod.getDoc(fbMod.doc(fbDb, "users", fbAuth.currentUser.uid));
          if (snap.exists()) {
            const user = snap.data();
            const token = await fbAuth.currentUser.getIdToken();
            saveSession(user, token);
            return user;
          }
        } catch {
          // ignore
        }
      }
    }
    await clearSession();
    return null;
  }
  const token = localStorage.getItem("ch_token");
  if (!token) return null;
  try {
    const res = await apiRequest("/api/auth/me");
    saveSession(res.user, token);
    return res.user;
  } catch {
    await clearSession();
    return null;
  }
}

export async function registerCitizen({ name, email, mobile, password }) {
  if (await ensureFirebase()) {
    try {
      const cred = await fbMod.createUserWithEmailAndPassword(fbAuth, email.trim(), password);
      if (typeof fbMod.updateProfile === "function") {
        await fbMod.updateProfile(cred.user, { displayName: name.trim() });
      }
      const user = {
        userId: cred.user.uid,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
        role: "citizen",
        createdAt: new Date().toISOString(),
      };
      await fbMod.setDoc(fbMod.doc(fbDb, "users", cred.user.uid), user);
      const token = await cred.user.getIdToken();
      saveSession(user, token);
      return user;
    } catch (err) {
      throw mapFirebaseError(err);
    }
  }
  const res = await apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, mobile, password }),
  });
  saveSession(res.user, res.token);
  return res.user;
}

export async function loginUser({ email, password }) {
  if (await ensureFirebase()) {
    try {
      const cred = await fbMod.signInWithEmailAndPassword(fbAuth, email.trim(), password);
      const token = await cred.user.getIdToken();
      localStorage.setItem("ch_token", token);
      // Fetch authoritative role & profile via verified backend (or Firestore fallback)
      let user = null;
      try {
        const res = await apiRequest("/api/auth/me", { token });
        user = res.user;
      } catch {
        const snap = await fbMod.getDoc(fbMod.doc(fbDb, "users", cred.user.uid));
        user = snap.exists()
          ? snap.data()
          : { userId: cred.user.uid, email: cred.user.email, name: cred.user.displayName || cred.user.email, role: "citizen" };
      }
      saveSession(user, token);
      return user;
    } catch (err) {
      throw mapFirebaseError(err);
    }
  }
  const res = await apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  saveSession(res.user, res.token);
  return res.user;
}

export async function uploadImageFile(file, folder = "complaints") {
  if (USE_FIREBASE_STORAGE && await ensureFirebase() && fbAuth?.currentUser) {
    try {
      const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const storagePath = `${folder}/${fbAuth.currentUser.uid}/${safeName}`;
      const storageRef = fbMod.ref(fbStorage, storagePath);
      await fbMod.uploadBytes(storageRef, file, { contentType: file.type || "image/jpeg" });
      const url = await fbMod.getDownloadURL(storageRef);
      return { imageUrl: url };
    } catch (err) {
      throw mapFirebaseError(err);
    }
  }
  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);
  return apiRequest("/api/upload", { method: "POST", body: form });
}

export async function analyzeComplaintWithAI({ description, categoryHint, file }) {
  const form = new FormData();
  form.append("description", description);
  if (categoryHint) form.append("categoryHint", categoryHint);
  if (file) form.append("image", file);
  return apiRequest("/api/ai/analyze-complaint", { method: "POST", body: form });
}

export async function submitComplaint(payload) {
  return apiRequest("/api/complaints", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchComplaints() {
  return apiRequest("/api/complaints");
}

export async function fetchComplaintDetail(complaintId) {
  return apiRequest(`/api/complaints/${encodeURIComponent(complaintId)}`);
}

export async function authorityUpdateComplaint(complaintId, payload) {
  return apiRequest(`/api/complaints/${encodeURIComponent(complaintId)}/authority-update`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function reviewDuplicateComplaint(complaintId, action, masterTicketId = null) {
  return apiRequest(`/api/complaints/${encodeURIComponent(complaintId)}/review-duplicate`, {
    method: "POST",
    body: JSON.stringify({ action, masterTicketId }),
  });
}

export async function fetchWorkers() {
  return apiRequest("/api/auth/workers");
}

export async function fetchNotifications() {
  return apiRequest("/api/notifications");
}

export async function markNotificationRead(notificationId) {
  return apiRequest(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: "POST",
  });
}

export async function submitRepairEvidence(complaintId, afterImageFile, workerNote) {
  const form = new FormData();
  form.append("afterImage", afterImageFile);
  form.append("workerNote", workerNote || "");
  return apiRequest(`/api/repairs/${encodeURIComponent(complaintId)}/submit`, {
    method: "POST",
    body: form,
  });
}

export async function fetchRepairEvidence() {
  return apiRequest("/api/repairs");
}

export async function decideRepairEvidence(evidenceId, decision, note = "") {
  return apiRequest(`/api/repairs/${encodeURIComponent(evidenceId)}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision, note }),
  });
}

export async function scanSlaOverdue() {
  return apiRequest("/api/sla/scan-overdue", { method: "POST" });
}

export async function generateRtiDraft(complaintId) {
  return apiRequest(`/api/rti/draft/${encodeURIComponent(complaintId)}`, {
    method: "POST",
  });
}

export async function fetchPublicStats() {
  return apiRequest("/api/stats/public");
}

export async function fetchMapComplaints(lat = null, lng = null, radiusMeters = 5000) {
  const qs = new URLSearchParams();
  if (lat !== null && lng !== null) {
    qs.set("lat", String(lat));
    qs.set("lng", String(lng));
    qs.set("radiusMeters", String(radiusMeters));
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest(`/api/complaints/map${suffix}`);
}

export async function fetchPublicComplaint(complaintId) {
  return apiRequest(`/api/complaints/public/${encodeURIComponent(complaintId)}`);
}

export async function fetchConfigStatus() {
  return apiRequest("/api/config/status");
}

export async function seedDemoDataset() {
  return apiRequest("/api/complaints/seed-demo", { method: "POST" });
}

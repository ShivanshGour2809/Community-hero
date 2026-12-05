import {
  clearSession,
  fetchConfigStatus,
  fetchPublicStats,
  getStoredUser,
  refreshCurrentUser,
} from "./data-service.js";
import { initThemeToggle, renderAuthNav } from "./ui-utils.js";

initThemeToggle();

async function initLanding() {
  let user = getStoredUser();
  if (user) {
    user = (await refreshCurrentUser()) || user;
  }

  renderAuthNav(user, async () => {
    await clearSession();
    window.location.reload();
  });

  const exploreBtn = document.getElementById("explore-dash-btn");
  if (exploreBtn && user) {
    exploreBtn.href =
      user.role === "authority" || user.role === "admin" || user.role === "worker"
        ? "authority.html"
        : "citizen.html";
  }

  // Load actual database statistics (never static fake numbers)
  try {
    const stats = await fetchPublicStats();
    document.getElementById("stat-total").textContent = stats.totalComplaints ?? 0;
    document.getElementById("stat-resolved").textContent = stats.resolvedIssues ?? 0;
    document.getElementById("stat-active").textContent = stats.activeComplaints ?? 0;
    document.getElementById("stat-communities").textContent = stats.communitiesServed ?? 0;
  } catch (err) {
    console.error("Failed to load stats:", err);
  }

  // Show transparent integration mode banner if Firebase/Gemini keys are not yet configured
  try {
    const cfg = await fetchConfigStatus();
    const banner = document.getElementById("env-banner");
    const bannerText = document.getElementById("env-banner-text");
    const closeBtn = document.getElementById("env-banner-close");
    if (closeBtn && banner) {
      closeBtn.addEventListener("click", () => {
        banner.style.display = "none";
      });
    }
    const notes = [];
    if (cfg.persistenceMode === "firebase-firestore") {
      notes.push("Firebase Cloud Firestore Active");
    } else if (cfg.persistenceMode === "local-sqlite-mirror") {
      notes.push("Local Persistent Mode (SQLite mirror active; configure Firebase in js/firebase-config.js for Cloud Sync)");
    }
    if (!cfg.integrations?.gemini?.configured) {
      notes.push("Gemini Flash key not set in .env (using transparent fallback triage)");
    } else {
      notes.push(`Gemini AI Ready (${cfg.integrations.gemini.model})`);
    }
    if (notes.length > 0 && banner && bannerText) {
      banner.style.display = "flex";
      bannerText.textContent = notes.join("  •  ");
    }
  } catch {
    // ignore
  }
}

initLanding();

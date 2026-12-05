import {
  clearSession,
  fetchMapComplaints,
  fetchPublicComplaint,
  getStoredUser,
} from "./data-service.js";
import { createCivicMap, renderComplaintMarkers } from "./map-utils.js";
import {
  escapeHtml,
  formatDate,
  initThemeToggle,
  renderAuthNav,
  severityBadge,
  showToast,
  statusBadge,
} from "./ui-utils.js";

initThemeToggle();

const user = getStoredUser();
renderAuthNav(user, async () => {
  await clearSession();
  window.location.reload();
});

const map = createCivicMap("public-map", [28.6139, 77.2090], 13);
let markersLayer = null;

async function loadMap(lat = null, lng = null, radius = 5000) {
  try {
    const res = await fetchMapComplaints(lat, lng, radius);
    markersLayer = renderComplaintMarkers(map, res.complaints || [], markersLayer);
    if ((res.complaints || []).length === 0) {
      showToast("No complaints found in this area yet.", "info");
    }
  } catch (err) {
    showToast("Failed to load map data: " + err.message, "error");
  }
}

async function trackById(cid) {
  const resultBox = document.getElementById("track-result");
  resultBox.innerHTML = `<p style="color:var(--text-muted);">Searching database...</p>`;
  try {
    const data = await fetchPublicComplaint(cid);
    const c = data.complaint;
    const history = data.history || [];
    const evidences = data.repairEvidence || [];

    const timelineHtml = history
      .map(
        (h) => `
        <div class="timeline-item">
          <span class="timeline-dot"></span>
          <div style="font-weight:600;font-size:0.88rem;">${escapeHtml(h.newStatus)}</div>
          <div style="font-size:0.82rem;color:var(--text-secondary);">${escapeHtml(h.note || "")}</div>
          <div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(formatDate(h.timestamp))}</div>
        </div>
      `
      )
      .join("");

    const evHtml = evidences.length
      ? evidences
          .map(
            (ev) => `
          <div style="margin-top:12px;padding:12px;border:1px solid var(--border);border-radius:10px;">
            <strong>Repair Audit (${escapeHtml(ev.finalDecision)})</strong>
            <div class="grid-2" style="gap:8px;margin-top:8px;">
              ${ev.beforeImage ? `<img src="${escapeHtml(ev.beforeImage)}" style="border-radius:8px;max-height:130px;" />` : ""}
              <img src="${escapeHtml(ev.afterImage)}" style="border-radius:8px;max-height:130px;" />
            </div>
          </div>
        `
          )
          .join("")
      : "";

    resultBox.innerHTML = `
      <div style="border-top:1px solid var(--border);padding-top:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <strong class="mono" style="font-size:1.05rem;">${escapeHtml(c.complaintId)}</strong>
          <div>${statusBadge(c.status, c.isOverdue)} ${severityBadge(c.severity)}</div>
        </div>
        ${c.masterTicketId ? `<div class="alert alert-warning" style="font-size:0.84rem;">Linked to Master Ticket <strong class="mono">${escapeHtml(c.masterTicketId)}</strong> (${c.associatedReportCount} associated citizen reports)</div>` : ""}
        ${c.imageUrl ? `<img src="${escapeHtml(c.imageUrl)}" style="max-height:200px;border-radius:10px;margin-bottom:12px;" />` : ""}
        <p style="margin:0 0 8px;"><strong>Category:</strong> ${escapeHtml(c.category)}</p>
        <p style="margin:0 0 8px;"><strong>Description:</strong> ${escapeHtml(c.description)}</p>
        <p style="margin:0 0 14px;font-size:0.84rem;color:var(--text-secondary);"><strong>Location:</strong> ${escapeHtml(c.address || `${c.latitude}, ${c.longitude}`)}</p>
        <h4 style="margin:0 0 10px;">Status Timeline</h4>
        <div class="timeline">${timelineHtml}</div>
        ${evHtml}
      </div>
    `;

    map.setView([c.latitude, c.longitude], 16);
  } catch (err) {
    resultBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
}

document.getElementById("track-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const cid = document.getElementById("track-id-input").value.trim();
  if (cid) trackById(cid);
});

document.getElementById("all-map-btn").addEventListener("click", () => loadMap());

document.getElementById("near-me-btn").addEventListener("click", () => {
  if (!navigator.geolocation) {
    showToast("GPS not supported in this browser.", "warning");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      loadMap(pos.coords.latitude, pos.coords.longitude, 3000);
      showToast("Filtered complaints within 3 km of your location.", "success");
    },
    () => showToast("GPS permission denied.", "warning")
  );
});

loadMap();

const params = new URLSearchParams(window.location.search);
const initialId = params.get("id");
if (initialId) {
  document.getElementById("track-id-input").value = initialId;
  trackById(initialId);
}

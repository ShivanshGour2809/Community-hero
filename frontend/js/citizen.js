import {
  analyzeComplaintWithAI,
  clearSession,
  fetchComplaintDetail,
  fetchComplaints,
  fetchMapComplaints,
  fetchNotifications,
  generateRtiDraft,
  getStoredUser,
  markNotificationRead,
  refreshCurrentUser,
  submitComplaint,
  uploadImageFile,
} from "./data-service.js";
import { attachLocationPicker, createCivicMap, renderComplaintMarkers } from "./map-utils.js";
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

let currentUser = getStoredUser();
let pickerMap = null;
let pickerControl = null;
let nearbyMap = null;
let nearbyMarkersLayer = null;
let lastAiAnalysis = null;

async function bootstrap() {
  if (!currentUser) {
    window.location.href = "auth.html";
    return;
  }
  const refreshed = await refreshCurrentUser();
  if (!refreshed) {
    window.location.href = "auth.html";
    return;
  }
  currentUser = refreshed;

  document.getElementById("citizen-welcome").textContent =
    `Signed in as ${currentUser.name} (${currentUser.email}) • Role: ${currentUser.role}`;

  renderAuthNav(currentUser, async () => {
    await clearSession();
    window.location.href = "auth.html";
  });

  setupTabs();
  setupPickerMap();
  setupReportForm();
  await Promise.all([loadMyComplaints(), loadNotifications()]);
}

function setupTabs() {
  const btns = document.querySelectorAll(".tab-btn");
  btns.forEach((btn) => {
    btn.addEventListener("click", () => {
      btns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      const target = document.getElementById(`tab-${btn.dataset.tab}`);
      target?.classList.add("active");

      if (btn.dataset.tab === "report" && pickerMap) {
        setTimeout(() => pickerMap.invalidateSize(), 120);
      }
      if (btn.dataset.tab === "nearby-map") {
        initOrRefreshNearbyMap();
      }
    });
  });
}

function setupPickerMap() {
  const latInput = document.getElementById("comp-lat");
  const lngInput = document.getElementById("comp-lng");
  const lat = Number(latInput.value) || 28.6139;
  const lng = Number(lngInput.value) || 77.2090;

  pickerMap = createCivicMap("picker-map", [lat, lng], 14);
  pickerControl = attachLocationPicker(pickerMap, lat, lng, (newLat, newLng) => {
    latInput.value = newLat;
    lngInput.value = newLng;
    document.getElementById("gps-status").textContent = `Pinned manually: ${newLat}, ${newLng}`;
  });

  const syncFromInputs = () => {
    const la = Number(latInput.value);
    const ln = Number(lngInput.value);
    if (!Number.isNaN(la) && !Number.isNaN(ln) && pickerControl) {
      pickerControl.setPosition(la, ln);
    }
  };
  latInput.addEventListener("change", syncFromInputs);
  lngInput.addEventListener("change", syncFromInputs);

  document.getElementById("gps-btn").addEventListener("click", () => {
    const status = document.getElementById("gps-status");
    if (!navigator.geolocation) {
      status.textContent = "Browser GPS unsupported. Please click on the map to select manually.";
      showToast("GPS unavailable — select location manually on the map.", "warning");
      return;
    }
    status.textContent = "Requesting GPS permission...";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const la = Number(pos.coords.latitude.toFixed(6));
        const ln = Number(pos.coords.longitude.toFixed(6));
        latInput.value = la;
        lngInput.value = ln;
        pickerControl?.setPosition(la, ln);
        status.textContent = `GPS locked: ${la}, ${ln}`;
        showToast("GPS coordinates captured!", "success");
      },
      (err) => {
        status.textContent = `GPS unavailable (${err.message}). Click on map to pin manually.`;
        showToast("GPS permission denied or unavailable. Use manual map pin.", "warning");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });
}

function renderAiPreview(analysis) {
  const card = document.getElementById("ai-preview-card");
  const body = document.getElementById("ai-preview-body");
  const badge = document.getElementById("ai-source-badge");
  card.style.display = "block";
  badge.textContent = analysis.aiSource || "AI Triage";

  body.innerHTML = `
    <div style="display:grid;gap:8px;">
      <div><strong>Detected Problem:</strong> ${escapeHtml(analysis.detectedProblem)}</div>
      <div><strong>Suggested Category:</strong> <span class="badge badge-assigned">${escapeHtml(analysis.suggestedCategory)}</span></div>
      <div><strong>Predicted Severity:</strong> ${severityBadge(analysis.severity)}</div>
      <div><strong>Recommended Priority:</strong> ${escapeHtml(analysis.recommendedPriority)}</div>
      <div><strong>Explanation:</strong> ${escapeHtml(analysis.shortExplanation)}</div>
      ${analysis.warning ? `<div class="alert alert-warning" style="margin:6px 0 0;">${escapeHtml(analysis.warning)}</div>` : ""}
    </div>
  `;
}

function setupReportForm() {
  const photoInput = document.getElementById("comp-photo");
  const previewWrap = document.getElementById("photo-preview-wrap");
  const previewImg = document.getElementById("photo-preview");

  photoInput.addEventListener("change", () => {
    lastAiAnalysis = null;
    const file = photoInput.files?.[0];
    if (!file) {
      previewWrap.style.display = "none";
      return;
    }
    previewImg.src = URL.createObjectURL(file);
    previewWrap.style.display = "block";
  });

  document.getElementById("comp-desc").addEventListener("input", () => {
    lastAiAnalysis = null;
  });
  document.getElementById("comp-category").addEventListener("change", () => {
    lastAiAnalysis = null;
  });

  document.getElementById("ai-preview-btn").addEventListener("click", async () => {
    const desc = document.getElementById("comp-desc").value.trim();
    if (desc.length < 5) {
      showToast("Please enter at least 5 characters in the problem description first.", "warning");
      return;
    }
    const btn = document.getElementById("ai-preview-btn");
    btn.disabled = true;
    btn.textContent = "Analyzing...";
    try {
      const res = await analyzeComplaintWithAI({
        description: desc,
        categoryHint: document.getElementById("comp-category").value || null,
        file: photoInput.files?.[0] || null,
      });
      lastAiAnalysis = res.analysis;
      renderAiPreview(res.analysis);
      showToast("AI preliminary analysis ready.", "success");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "✨ Preview AI Analysis";
    }
  });

  document.getElementById("complaint-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const file = photoInput.files?.[0];
    if (!file) {
      showToast("Please upload one photograph of the issue.", "warning");
      return;
    }
    const submitBtn = document.getElementById("submit-comp-btn");
    submitBtn.disabled = true;
    submitBtn.textContent = "Uploading & Analyzing...";

    try {
      // 1. Upload photograph securely
      const uploaded = await uploadImageFile(file, "complaints");

      // 2. Run Gemini AI analysis if not previewed yet
      const description = document.getElementById("comp-desc").value.trim();
      const categoryHint = document.getElementById("comp-category").value || null;
      if (!lastAiAnalysis) {
        const aiRes = await analyzeComplaintWithAI({ description, categoryHint, file });
        lastAiAnalysis = aiRes.analysis;
      }
      renderAiPreview(lastAiAnalysis);

      // 3. Submit complaint + Scikit-Learn duplicate detection
      const res = await submitComplaint({
        description,
        category: categoryHint,
        latitude: Number(document.getElementById("comp-lat").value),
        longitude: Number(document.getElementById("comp-lng").value),
        address: document.getElementById("comp-address").value.trim(),
        imageUrl: uploaded.imageUrl,
        aiAnalysis: lastAiAnalysis,
      });

      const c = res.complaint;
      const dup = res.duplicateReport;
      const resultCard = document.getElementById("submission-result-card");
      resultCard.style.display = "block";

      let dupBanner = "";
      if (dup?.isDuplicateDetected) {
        dupBanner = `
          <div class="alert alert-warning" style="margin-top:12px;">
            <strong>${escapeHtml(dup.message)}</strong><br />
            Master Complaint ID: <span class="mono">${escapeHtml(dup.masterTicketId)}</span> &bull;
            Associated Citizen Reports: <strong>${dup.associatedReportCount}</strong>
            <div style="font-size:0.8rem;margin-top:4px;">Your individual report has been preserved and linked to this master ticket.</div>
          </div>
        `;
      } else if (dup?.needsAuthorityReview) {
        dupBanner = `
          <div class="alert alert-info" style="margin-top:12px;">
            <strong>Potential Nearby Match Detected:</strong> ${escapeHtml(dup.message)}
          </div>
        `;
      }

      resultCard.innerHTML = `
        <div class="alert alert-success" style="margin-bottom:8px;">
          <strong>Complaint Submitted Successfully!</strong>
        </div>
        <div style="font-size:0.9rem;">
          <div><strong>Complaint ID:</strong> <span class="mono">${escapeHtml(c.complaintId)}</span></div>
          <div><strong>Category:</strong> ${escapeHtml(c.category)} &bull; <strong>Suggested Severity:</strong> ${severityBadge(c.severity)}</div>
          <div><strong>Status:</strong> ${statusBadge(c.status)}</div>
        </div>
        ${dupBanner}
      `;

      showToast(`Complaint ${c.complaintId} submitted!`, "success");
      e.target.reset();
      previewWrap.style.display = "none";
      lastAiAnalysis = null;
      pickerControl?.setPosition(Number(document.getElementById("comp-lat").value), Number(document.getElementById("comp-lng").value));
      document.getElementById("gps-status").textContent = "Click map on the right or use GPS";
      await Promise.all([loadMyComplaints(), loadNotifications()]);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit Complaint";
    }
  });
}

async function loadMyComplaints() {
  const tbody = document.getElementById("my-complaints-tbody");
  try {
    const res = await fetchComplaints();
    const list = res.complaints || [];
    document.getElementById("my-count").textContent = list.length;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:26px;">You haven't submitted any complaints yet. Use the "Report a Problem" tab to submit your first report.</td></tr>`;
      return;
    }

    tbody.innerHTML = list
      .map((c) => {
        const imgHtml = c.imageUrl
          ? `<img class="thumb-img" src="${escapeHtml(c.imageUrl)}" alt="Evidence" />`
          : `<div class="thumb-img" style="display:grid;place-items:center;font-size:0.7rem;color:var(--text-muted);">No Img</div>`;

        const dupNote = c.masterTicketId
          ? `<div style="font-size:0.76rem;color:var(--primary);margin-top:3px;">Linked to Master: <span class="mono">${escapeHtml(c.masterTicketId)}</span> (${c.associatedReportCount} reports)</div>`
          : "";

        return `
          <tr>
            <td><span class="mono" style="font-weight:600;">${escapeHtml(c.complaintId)}</span>${dupNote}</td>
            <td>${imgHtml}</td>
            <td>
              <strong>${escapeHtml(c.category)}</strong>
              <div style="font-size:0.8rem;color:var(--text-secondary);max-width:260px;">${escapeHtml(c.description.slice(0, 85))}${c.description.length > 85 ? "..." : ""}</div>
            </td>
            <td style="font-size:0.82rem;">${escapeHtml(formatDate(c.createdAt))}</td>
            <td>${severityBadge(c.severity)}</td>
            <td>${statusBadge(c.status, c.isOverdue)}</td>
            <td>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="btn btn-outline btn-sm view-detail-btn" data-id="${escapeHtml(c.complaintId)}" type="button">Timeline</button>
                <button class="btn btn-outline btn-sm rti-draft-btn" data-id="${escapeHtml(c.complaintId)}" type="button">RTI Draft</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll(".view-detail-btn").forEach((b) => {
      b.addEventListener("click", () => openDetailModal(b.dataset.id));
    });
    tbody.querySelectorAll(".rti-draft-btn").forEach((b) => {
      b.addEventListener("click", () => openRtiModal(b.dataset.id));
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="color:var(--danger);">${escapeHtml(err.message)}</td></tr>`;
  }
}

async function loadNotifications() {
  const container = document.getElementById("notifications-list");
  try {
    const res = await fetchNotifications();
    const list = res.notifications || [];
    const unread = list.filter((n) => !n.read).length;
    document.getElementById("notif-count").textContent = list.length;
    document.getElementById("unread-pill").textContent = `${unread} Unread Alert${unread === 1 ? "" : "s"}`;

    if (list.length === 0) {
      container.innerHTML = `<p style="margin:0;color:var(--text-muted);">No notifications yet.</p>`;
      return;
    }

    container.innerHTML = list
      .map(
        (n) => `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);">
          <div>
            <div style="font-weight:${n.read ? "500" : "700"};font-size:0.9rem;">${escapeHtml(n.message)}</div>
            <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(formatDate(n.createdAt))} &bull; Ticket <span class="mono">${escapeHtml(n.complaintId)}</span></div>
          </div>
          ${n.read ? `<span style="font-size:0.76rem;color:var(--text-muted);">Read</span>` : `<button class="btn btn-outline btn-sm mark-read-btn" data-id="${escapeHtml(n.notificationId)}" type="button">Mark Read</button>`}
        </div>
      `
      )
      .join("");

    container.querySelectorAll(".mark-read-btn").forEach((b) => {
      b.addEventListener("click", async () => {
        await markNotificationRead(b.dataset.id);
        await loadNotifications();
      });
    });
  } catch (err) {
    container.innerHTML = `<p style="color:var(--danger);">${escapeHtml(err.message)}</p>`;
  }
}

const modal = document.getElementById("detail-modal");
document.getElementById("modal-close").addEventListener("click", () => modal.classList.remove("open"));
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.classList.remove("open");
});

async function openDetailModal(complaintId) {
  const title = document.getElementById("modal-title");
  const body = document.getElementById("modal-body");
  title.textContent = `Complaint Timeline — ${complaintId}`;
  body.innerHTML = `<p style="color:var(--text-muted);">Loading complaint timeline...</p>`;
  modal.classList.add("open");

  try {
    const data = await fetchComplaintDetail(complaintId);
    const c = data.complaint;
    const history = data.history || [];
    const evidences = data.repairEvidence || [];

    const timelineHtml = history
      .map(
        (h) => `
        <div class="timeline-item">
          <span class="timeline-dot"></span>
          <div style="font-weight:600;font-size:0.9rem;">${escapeHtml(h.newStatus)}</div>
          <div style="font-size:0.82rem;color:var(--text-secondary);">${escapeHtml(h.note || "")}</div>
          <div style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(formatDate(h.timestamp))} (${escapeHtml(h.updatedByRole)})</div>
        </div>
      `
      )
      .join("");

    const evidenceHtml = evidences.length
      ? evidences
          .map(
            (ev) => `
          <div style="margin-top:12px;padding:12px;border:1px solid var(--border);border-radius:10px;">
            <div style="font-weight:600;margin-bottom:8px;">Repair Verification (${escapeHtml(ev.finalDecision)})</div>
            <div class="grid-2" style="gap:10px;">
              <div>
                <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;">Before Repair</div>
                ${ev.beforeImage ? `<img src="${escapeHtml(ev.beforeImage)}" style="border-radius:8px;max-height:150px;" />` : "No image"}
              </div>
              <div>
                <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;">After Repair</div>
                <img src="${escapeHtml(ev.afterImage)}" style="border-radius:8px;max-height:150px;" />
              </div>
            </div>
            ${ev.aiVerification ? `<div style="margin-top:8px;font-size:0.82rem;"><strong>AI Assessment:</strong> ${escapeHtml(ev.aiVerification.verificationResult)} — ${escapeHtml(ev.aiVerification.observations)}</div>` : ""}
          </div>
        `
          )
          .join("")
      : "";

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
        <div>${statusBadge(c.status, c.isOverdue)} ${severityBadge(c.severity)}</div>
        <div style="font-size:0.82rem;color:var(--text-muted);">Deadline: ${c.deadline ? escapeHtml(formatDate(c.deadline)) : "Not assigned"}</div>
      </div>
      ${c.masterTicketId ? `<div class="alert alert-warning">This issue has already been reported by other citizens. Linked Master Ticket: <strong class="mono">${escapeHtml(c.masterTicketId)}</strong> (${c.associatedReportCount} associated reports)</div>` : ""}
      ${c.imageUrl ? `<img src="${escapeHtml(c.imageUrl)}" style="max-height:220px;border-radius:10px;margin-bottom:14px;" />` : ""}
      <p style="margin:0 0 12px;"><strong>Description:</strong> ${escapeHtml(c.description)}</p>
      <p style="margin:0 0 16px;font-size:0.86rem;color:var(--text-secondary);"><strong>Location:</strong> ${escapeHtml(c.address || "Pinned GPS")} (${c.latitude}, ${c.longitude})</p>
      <h4 style="margin:0 0 12px;">Status History</h4>
      <div class="timeline">${timelineHtml}</div>
      ${evidenceHtml}
    `;
  } catch (err) {
    body.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
}

async function openRtiModal(complaintId) {
  const title = document.getElementById("modal-title");
  const body = document.getElementById("modal-body");
  title.textContent = `RTI Request Draft — ${complaintId}`;
  body.innerHTML = `<p style="color:var(--text-muted);">Generating Right to Information draft...</p>`;
  modal.classList.add("open");

  try {
    const data = await generateRtiDraft(complaintId);
    const statusNote = data.isOverdue
      ? `<div class="alert alert-danger"><strong>SLA Overdue by ${data.overdueDays} day(s):</strong> Eligible for RTI escalation.</div>`
      : `<div class="alert alert-warning"><strong>Advisory Preview:</strong> This complaint is not past an expired SLA deadline yet, but you can review the draft below.</div>`;

    body.innerHTML = `
      ${statusNote}
      <div class="alert alert-info">${escapeHtml(data.manualSubmissionNotice)}</div>
      <div class="pre-box" id="rti-draft-text">${escapeHtml(data.draftText)}</div>
      <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;">
        <button id="copy-rti-btn" class="btn btn-primary btn-sm" type="button">Copy Draft</button>
        <button id="dl-rti-btn" class="btn btn-outline btn-sm" type="button">Download .txt</button>
      </div>
    `;

    document.getElementById("copy-rti-btn").addEventListener("click", async () => {
      await navigator.clipboard.writeText(data.draftText);
      showToast("RTI draft copied to clipboard.", "success");
    });

    document.getElementById("dl-rti-btn").addEventListener("click", () => {
      const blob = new Blob([data.draftText], { type: "text/plain" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `RTI_Draft_${complaintId}.txt`;
      a.click();
    });
  } catch (err) {
    body.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
}

async function initOrRefreshNearbyMap() {
  const lat = Number(document.getElementById("comp-lat").value) || 28.6139;
  const lng = Number(document.getElementById("comp-lng").value) || 77.2090;
  const radius = Number(document.getElementById("nearby-radius").value) || 5000;

  if (!nearbyMap) {
    nearbyMap = createCivicMap("nearby-map-canvas", [lat, lng], 13);
    document.getElementById("refresh-nearby-btn").addEventListener("click", initOrRefreshNearbyMap);
    document.getElementById("nearby-radius").addEventListener("change", initOrRefreshNearbyMap);
  }
  setTimeout(() => nearbyMap?.invalidateSize(), 120);

  try {
    const res = await fetchMapComplaints(lat, lng, radius);
    nearbyMarkersLayer = renderComplaintMarkers(nearbyMap, res.complaints || [], nearbyMarkersLayer);
  } catch (err) {
    showToast("Could not load nearby map complaints: " + err.message, "error");
  }
}

bootstrap();

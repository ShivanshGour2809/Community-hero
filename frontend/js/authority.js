import { apiRequest } from "./api-client.js";
import {
  authorityUpdateComplaint,
  clearSession,
  decideRepairEvidence,
  fetchComplaintDetail,
  fetchComplaints,
  fetchRepairEvidence,
  fetchWorkers,
  generateRtiDraft,
  getStoredUser,
  refreshCurrentUser,
  reviewDuplicateComplaint,
  scanSlaOverdue,
  seedDemoDataset,
  submitRepairEvidence,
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

let currentUser = getStoredUser();
let allComplaints = [];
let workers = [];
let repairEvidences = [];
let authMap = null;
let authMapLayer = null;
let modalMap = null;
const charts = {};

async function bootstrap() {
  if (!currentUser) {
    document.getElementById("access-denied").style.display = "block";
    renderAuthNav(null, () => {});
    return;
  }

  const refreshed = await refreshCurrentUser();
  if (!refreshed || !["authority", "admin", "worker"].includes(refreshed.role)) {
    document.getElementById("access-denied").style.display = "block";
    renderAuthNav(refreshed, async () => {
      await clearSession();
      window.location.href = "auth.html";
    });
    return;
  }

  currentUser = refreshed;
  document.getElementById("console-root").style.display = "block";
  document.getElementById("auth-welcome").textContent =
    `Signed in as ${currentUser.name} • Role: ${currentUser.role.toUpperCase()}`;

  renderAuthNav(currentUser, async () => {
    await clearSession();
    window.location.href = "auth.html";
  });

  if (currentUser.role === "worker") {
    document.getElementById("seed-demo-btn").style.display = "none";
    document.getElementById("scan-sla-btn").style.display = "none";
  }

  setupTabs();
  setupTopActions();
  setupFilters();
  setupWorkerRepairForm();
  await loadAllData();
  await loadWhatsAppStatus();
}

function setupTabs() {
  const btns = document.querySelectorAll(".tab-btn");
  btns.forEach((btn) => {
    btn.addEventListener("click", () => {
      btns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      document.getElementById(`tab-${btn.dataset.tab}`)?.classList.add("active");
      if (btn.dataset.tab === "analytics") {
        renderAnalyticsCharts();
        renderAuthorityMap();
      }
    });
  });
}

function setupTopActions() {
  document.getElementById("refresh-all-btn").addEventListener("click", loadAllData);

  document.getElementById("seed-demo-btn").addEventListener("click", async () => {
    try {
      const res = await seedDemoDataset();
      showToast(res.seeded ? `Loaded ${res.count} sample complaints.` : res.message, "info");
      await loadAllData();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  document.getElementById("scan-sla-btn").addEventListener("click", async () => {
    try {
      const res = await scanSlaOverdue();
      showToast(`SLA scan complete: ${res.overdueCount} overdue complaint(s) flagged.`, res.overdueCount ? "warning" : "success");
      await loadAllData();
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

function setupFilters() {
  ["filter-search", "filter-status", "filter-severity", "filter-category"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderComplaintsTable);
    document.getElementById(id).addEventListener("change", renderComplaintsTable);
  });
}

async function loadAllData() {
  try {
    const [compRes, repRes] = await Promise.all([fetchComplaints(), fetchRepairEvidence()]);
    allComplaints = compRes.complaints || [];
    repairEvidences = repRes.repairEvidence || [];

    if (["authority", "admin"].includes(currentUser.role)) {
      const wRes = await fetchWorkers();
      workers = wRes.workers || [];
    }

    updateKPIs();
    renderComplaintsTable();
    renderDuplicateQueue();
    renderRepairQueue();
    populateWorkerComplaintDropdown();
    renderSlaOverdueTab();
  } catch (err) {
    showToast("Failed to load console data: " + err.message, "error");
  }
}

function updateKPIs() {
  const total = allComplaints.length;
  const resolved = allComplaints.filter((c) => c.status === "Resolved").length;
  const pending = allComplaints.filter((c) => !["Resolved", "Rejected"].includes(c.status)).length;
  const high = allComplaints.filter((c) => ["High", "Critical"].includes(c.severity) && !["Resolved", "Rejected"].includes(c.status)).length;
  const overdue = allComplaints.filter((c) => c.isOverdue).length;

  document.getElementById("kpi-total").textContent = total;
  document.getElementById("kpi-pending").textContent = pending;
  document.getElementById("kpi-high").textContent = high;
  document.getElementById("kpi-resolved").textContent = resolved;
  document.getElementById("kpi-overdue").textContent = overdue;
}

function renderComplaintsTable() {
  const tbody = document.getElementById("authority-tbody");
  const q = document.getElementById("filter-search").value.trim().toLowerCase();
  const st = document.getElementById("filter-status").value;
  const sv = document.getElementById("filter-severity").value;
  const ct = document.getElementById("filter-category").value;

  const filtered = allComplaints.filter((c) => {
    if (st && c.status !== st) return false;
    if (sv && c.severity !== sv) return false;
    if (ct && c.category !== ct) return false;
    if (q && !`${c.complaintId} ${c.description} ${c.address}`.toLowerCase().includes(q)) return false;
    return true;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:24px;">No complaints match current filters.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((c) => {
      const imgHtml = c.imageUrl
        ? `<img class="thumb-img" src="${escapeHtml(c.imageUrl)}" alt="Photo" />`
        : `<div class="thumb-img" style="display:grid;place-items:center;font-size:0.7rem;color:var(--text-muted);">No Img</div>`;
      const isAuth = ["authority", "admin"].includes(currentUser.role);
      const dupBadge = c.masterTicketId
        ? `<div style="font-size:0.74rem;color:var(--primary);">Dup of ${escapeHtml(c.masterTicketId)}</div>`
        : c.duplicateStatus === "pending_review"
        ? `<div style="font-size:0.74rem;color:var(--warning);">Review Duplicate</div>`
        : "";

      return `
        <tr>
          <td><span class="mono" style="font-weight:600;">${escapeHtml(c.complaintId)}</span>${dupBadge}</td>
          <td>${imgHtml}</td>
          <td><strong>${escapeHtml(c.category)}</strong></td>
          <td style="font-size:0.8rem;">${escapeHtml(c.address || `${c.latitude}, ${c.longitude}`)}</td>
          <td>${severityBadge(c.severity)}</td>
          <td style="font-size:0.8rem;">${escapeHtml(formatDate(c.createdAt))}</td>
          <td>${statusBadge(c.status, c.isOverdue)}</td>
          <td style="font-size:0.82rem;">${escapeHtml(c.assignedWorkerName || c.assignedWorkerId || "Unassigned")}</td>
          <td>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${isAuth ? `<button class="btn btn-primary btn-sm manage-btn" data-id="${escapeHtml(c.complaintId)}" type="button">Manage</button>` : ""}
              <button class="btn btn-outline btn-sm rti-btn" data-id="${escapeHtml(c.complaintId)}" type="button">RTI</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  tbody.querySelectorAll(".manage-btn").forEach((b) => {
    b.addEventListener("click", () => openManageModal(b.dataset.id));
  });
  tbody.querySelectorAll(".rti-btn").forEach((b) => {
    b.addEventListener("click", () => openRtiModal(b.dataset.id));
  });
}

function renderAnalyticsCharts() {
  if (typeof window.Chart === "undefined") return;

  const countBy = (arr, key, keysOrder) => {
    const map = {};
    keysOrder.forEach((k) => (map[k] = 0));
    arr.forEach((item) => {
      const val = item[key] || "Other";
      map[val] = (map[val] || 0) + 1;
    });
    return { labels: Object.keys(map), values: Object.values(map) };
  };

  const statusData = countBy(allComplaints, "status", ["Submitted", "Under Review", "Assigned", "In Progress", "Resolved", "Rejected"]);
  const catData = countBy(allComplaints, "category", ["Roads", "Garbage", "Streetlights", "Water", "Drainage", "Other"]);
  const sevData = countBy(allComplaints, "severity", ["Low", "Medium", "High", "Critical"]);

  const build = (id, type, labels, values, colors) => {
    charts[id]?.destroy();
    const ctx = document.getElementById(id);
    if (!ctx) return;
    charts[id] = new window.Chart(ctx, {
      type,
      data: {
        labels,
        datasets: [{ data: values, backgroundColor: colors, borderRadius: 6 }],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: type === "doughnut", position: "bottom" } },
      },
    });
  };

  build("chart-status", "bar", statusData.labels, statusData.values, ["#0284c7", "#f59e0b", "#2563eb", "#7c3aed", "#10b981", "#ef4444"]);
  build("chart-category", "doughnut", catData.labels, catData.values, ["#2563eb", "#10b981", "#f59e0b", "#06b6d4", "#6366f1", "#64748b"]);
  build("chart-severity", "bar", sevData.labels, sevData.values, ["#10b981", "#f59e0b", "#f97316", "#ef4444"]);
}

function renderAuthorityMap() {
  if (!authMap) {
    authMap = createCivicMap("authority-map", [28.6139, 77.2090], 13);
  }
  setTimeout(() => authMap?.invalidateSize(), 120);
  authMapLayer = renderComplaintMarkers(authMap, allComplaints, authMapLayer);
}

function renderDuplicateQueue() {
  const container = document.getElementById("duplicate-list");
  const reviewItems = allComplaints.filter(
    (c) => c.duplicateStatus === "pending_review" || c.masterTicketId
  );
  document.getElementById("dup-review-count").textContent = reviewItems.length;

  if (reviewItems.length === 0) {
    container.innerHTML = `<div class="card"><p style="margin:0;color:var(--text-muted);">No duplicate or pending-review complaints detected.</p></div>`;
    return;
  }

  container.innerHTML = reviewItems
    .map((c) => {
      const targetId = c.masterTicketId || c.potentialDuplicateOf;
      const isPending = c.duplicateStatus === "pending_review";
      const isAuth = ["authority", "admin"].includes(currentUser.role);
      return `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong class="mono">${escapeHtml(c.complaintId)}</strong>
            <span class="badge ${isPending ? "badge-under-review" : "badge-assigned"}">${isPending ? "Needs Authority Review" : "Linked to Master"}</span>
          </div>
          <p style="font-size:0.88rem;margin:0 0 8px;">${escapeHtml(c.description)}</p>
          <div style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:12px;">
            Candidate Master Ticket: <strong class="mono">${escapeHtml(targetId || "N/A")}</strong> &bull; Reports on Master: <strong>${c.associatedReportCount || 1}</strong>
          </div>
          ${
            isAuth && isPending
              ? `<div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-primary btn-sm dup-act-btn" data-id="${escapeHtml(c.complaintId)}" data-action="link" data-master="${escapeHtml(targetId)}" type="button">Link to Master Ticket</button>
                  <button class="btn btn-outline btn-sm dup-act-btn" data-id="${escapeHtml(c.complaintId)}" data-action="keep_separate" type="button">Keep Separate</button>
                </div>`
              : ""
          }
        </div>
      `;
    })
    .join("");

  container.querySelectorAll(".dup-act-btn").forEach((b) => {
    b.addEventListener("click", async () => {
      try {
        await reviewDuplicateComplaint(b.dataset.id, b.dataset.action, b.dataset.master || null);
        showToast("Duplicate review updated.", "success");
        await loadAllData();
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  });
}

function populateWorkerComplaintDropdown() {
  const select = document.getElementById("repair-complaint-id");
  const eligible = allComplaints.filter((c) => !["Resolved", "Rejected"].includes(c.status));
  if (eligible.length === 0) {
    select.innerHTML = `<option value="">No active complaints available</option>`;
    return;
  }
  select.innerHTML = eligible
    .map((c) => `<option value="${escapeHtml(c.complaintId)}">${escapeHtml(c.complaintId)} — ${escapeHtml(c.category)} (${escapeHtml(c.status)})</option>`)
    .join("");
}

function setupWorkerRepairForm() {
  document.getElementById("worker-repair-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const cid = document.getElementById("repair-complaint-id").value;
    const file = document.getElementById("repair-after-file").files?.[0];
    const note = document.getElementById("repair-note").value.trim();
    if (!cid || !file) {
      showToast("Select a complaint and upload an after-repair photo.", "warning");
      return;
    }
    const btn = document.getElementById("submit-repair-btn");
    btn.disabled = true;
    btn.textContent = "Verifying with Gemini AI...";
    try {
      const res = await submitRepairEvidence(cid, file, note);
      const ai = res.evidence?.aiVerification;
      showToast(`Repair uploaded! AI Verdict: ${ai?.verificationResult || "Needs Manual Review"}`, "success");
      e.target.reset();
      await loadAllData();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Upload & Run AI Verification";
    }
  });
}

function renderRepairQueue() {
  const container = document.getElementById("repair-queue-list");
  document.getElementById("repair-count").textContent = repairEvidences.length;

  if (repairEvidences.length === 0) {
    container.innerHTML = `<p style="margin:0;color:var(--text-muted);">No after-repair evidence submitted yet.</p>`;
    return;
  }

  const isAuth = ["authority", "admin"].includes(currentUser.role);
  container.innerHTML = repairEvidences
    .map((ev) => {
      const ai = ev.aiVerification || {};
      const pending = ev.finalDecision === "Pending Authority Review";
      return `
        <div style="padding:14px;border:1px solid var(--border);border-radius:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong class="mono">${escapeHtml(ev.complaintId)}</strong>
            <span class="badge ${pending ? "badge-under-review" : "badge-resolved"}">${escapeHtml(ev.finalDecision)}</span>
          </div>
          <div class="grid-2" style="gap:10px;margin-bottom:10px;">
            <div>
              <div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:4px;">Before</div>
              ${ev.beforeImage ? `<img src="${escapeHtml(ev.beforeImage)}" style="border-radius:8px;max-height:130px;" />` : `<div style="font-size:0.8rem;color:var(--text-muted);">No before photo</div>`}
            </div>
            <div>
              <div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:4px;">After Repair</div>
              <img src="${escapeHtml(ev.afterImage)}" style="border-radius:8px;max-height:130px;" />
            </div>
          </div>
          <div style="font-size:0.83rem;background:var(--surface-subtle);padding:10px;border-radius:8px;margin-bottom:10px;">
            <strong>AI Verification:</strong> ${escapeHtml(ai.verificationResult || "Needs Manual Review")}<br />
            <span>${escapeHtml(ai.observations || "")}</span>
          </div>
          ${
            isAuth && pending
              ? `<div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-accent btn-sm ev-decide-btn" data-id="${escapeHtml(ev.evidenceId)}" data-decision="Approved - Resolved" type="button">Approve &amp; Mark Resolved</button>
                  <button class="btn btn-danger btn-sm ev-decide-btn" data-id="${escapeHtml(ev.evidenceId)}" data-decision="Rejected - Needs Rework" type="button">Reject &amp; Rework</button>
                </div>`
              : ""
          }
        </div>
      `;
    })
    .join("");

  container.querySelectorAll(".ev-decide-btn").forEach((b) => {
    b.addEventListener("click", async () => {
      try {
        await decideRepairEvidence(b.dataset.id, b.dataset.decision);
        showToast(`Decision saved: ${b.dataset.decision}`, "success");
        await loadAllData();
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  });
}

function renderSlaOverdueTab() {
  const container = document.getElementById("sla-overdue-list");
  const overdue = allComplaints.filter((c) => c.isOverdue);

  if (overdue.length === 0) {
    container.innerHTML = `<p style="margin:0;color:var(--text-muted);">No complaints are currently past their assigned SLA deadline.</p>`;
    return;
  }

  container.innerHTML = `
    <h3 style="margin:0 0 12px;font-size:1.05rem;">Overdue Complaints (${overdue.length})</h3>
    <div style="display:flex;flex-direction:column;gap:12px;">
      ${overdue
        .map(
          (c) => `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;padding:12px;border:1px solid var(--border);border-radius:10px;">
            <div>
              <strong class="mono">${escapeHtml(c.complaintId)}</strong> &bull; ${escapeHtml(c.category)} &bull; ${statusBadge(c.status, true)}
              <div style="font-size:0.84rem;color:var(--text-secondary);margin-top:4px;">${escapeHtml(c.description.slice(0, 110))}</div>
              <div style="font-size:0.78rem;color:var(--danger);">Deadline: ${escapeHtml(formatDate(c.deadline))} (Overdue by ${c.overdueDays} day(s))</div>
            </div>
            <button class="btn btn-outline btn-sm sla-rti-btn" data-id="${escapeHtml(c.complaintId)}" type="button">Generate RTI Draft</button>
          </div>
        `
        )
        .join("")}
    </div>
  `;

  container.querySelectorAll(".sla-rti-btn").forEach((b) => {
    b.addEventListener("click", () => openRtiModal(b.dataset.id));
  });
}

async function loadWhatsAppStatus() {
  try {
    const wa = await apiRequest("/api/whatsapp/status");
    const badge = document.getElementById("wa-status-badge");
    badge.textContent = wa.statusLabel;
    badge.className = `badge ${wa.configured ? "badge-resolved" : "badge-under-review"}`;
    document.getElementById("wa-disclaimer").textContent = wa.disclaimer;
    document.getElementById("wa-details").innerHTML = `
      <li><strong>Webhook Endpoint:</strong> <code>${escapeHtml(wa.webhookPath)}</code></li>
      <li><strong>Supported Inputs:</strong> ${wa.supportedInputs.map(escapeHtml).join(", ")}</li>
      <li><strong>Required Env Vars:</strong> ${wa.requiredEnvVars.map((v) => `<code>${escapeHtml(v)}</code>`).join(", ")}</li>
    `;

    document.getElementById("test-wa-btn").addEventListener("click", async () => {
      const samplePayload = {
        entry: [{
          changes: [{
            value: {
              contacts: [{ profile: { name: "WhatsApp Citizen Demo" } }],
              messages: [
                { from: "919876543210", type: "image", image: { id: "wa-media-101", caption: "Overflowing drain near Park Lane" } },
                { from: "919876543210", type: "location", location: { latitude: 28.6152, longitude: 77.2115, name: "Park Lane Ward 3" } },
              ],
            },
          }],
        }],
      };
      const res = await apiRequest("/api/whatsapp/webhook", {
        method: "POST",
        body: JSON.stringify(samplePayload),
      });
      const out = document.getElementById("wa-test-output");
      out.style.display = "block";
      out.textContent = JSON.stringify(res, null, 2);
    });
  } catch {
    // ignore
  }
}

// ---------------- Modals ----------------

const modal = document.getElementById("auth-modal");
document.getElementById("auth-modal-close").addEventListener("click", () => modal.classList.remove("open"));
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.classList.remove("open");
});

async function openManageModal(complaintId) {
  const title = document.getElementById("auth-modal-title");
  const body = document.getElementById("auth-modal-body");
  title.textContent = `Manage Complaint — ${complaintId}`;
  body.innerHTML = `<p style="color:var(--text-muted);">Loading complaint details...</p>`;
  modal.classList.add("open");

  try {
    const data = await fetchComplaintDetail(complaintId);
    const c = data.complaint;
    const ai = c.aiAnalysis || {};
    const history = data.history || [];

    const toLocalInput = (iso) => {
      if (!iso) return "";
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "";
      const pad = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };
    const deadlineLocal = toLocalInput(c.deadline);
    const workerOpts = [`<option value="">Unassigned</option>`]
      .concat(
        workers.map(
          (w) => `<option value="${escapeHtml(w.userId)}" ${c.assignedWorkerId === w.userId ? "selected" : ""}>${escapeHtml(w.name)}</option>`
        )
      )
      .join("");

    body.innerHTML = `
      ${c.imageUrl ? `<img src="${escapeHtml(c.imageUrl)}" style="max-height:200px;border-radius:10px;margin-bottom:12px;" />` : ""}
      <p style="margin:0 0 8px;"><strong>Citizen Report:</strong> ${escapeHtml(c.description)}</p>
      <div class="alert alert-info" style="font-size:0.84rem;">
        <strong>Gemini AI Advisory Triage:</strong> Suggested Category = <strong>${escapeHtml(ai.suggestedCategory || c.category)}</strong>,
        Suggested Severity = <strong>${escapeHtml(ai.severity || c.severity)}</strong><br />
        ${escapeHtml(ai.shortExplanation || "")}
      </div>

      <form id="authority-update-form" class="grid-2" style="gap:12px;">
        <div class="form-group">
          <label>Verified Category</label>
          <select id="upd-cat" class="select">
            ${["Roads", "Garbage", "Streetlights", "Water", "Drainage", "Other"]
              .map((cat) => `<option value="${cat}" ${c.category === cat ? "selected" : ""}>${cat}</option>`)
              .join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Verified Severity</label>
          <select id="upd-sev" class="select">
            ${["Low", "Medium", "High", "Critical"]
              .map((s) => `<option value="${s}" ${c.severity === s ? "selected" : ""}>${s}</option>`)
              .join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Complaint Status</label>
          <select id="upd-status" class="select">
            ${["Submitted", "Under Review", "Assigned", "In Progress", "Resolved", "Rejected"]
              .map((st) => `<option value="${st}" ${c.status === st ? "selected" : ""}>${st}</option>`)
              .join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Assign Field Worker</label>
          <select id="upd-worker" class="select">${workerOpts}</select>
        </div>
        <div class="form-group">
          <label>SLA Deadline (Local Time)</label>
          <input id="upd-deadline" class="input" type="datetime-local" value="${escapeHtml(deadlineLocal)}" />
        </div>
        <div class="form-group">
          <label>Authority Note</label>
          <input id="upd-note" class="input" type="text" placeholder="Action / inspection note..." />
        </div>
        <div style="grid-column:1/-1;">
          <button class="btn btn-primary" type="submit">Save Authority Decision</button>
        </div>
      </form>

      <h4 style="margin:18px 0 8px;">Complaint Location</h4>
      <div id="modal-mini-map" class="map-box" style="height:210px;margin-bottom:16px;"></div>

      <h4 style="margin:0 0 10px;">Status History</h4>
      <div class="timeline">
        ${history
          .map(
            (h) => `
            <div class="timeline-item">
              <span class="timeline-dot"></span>
              <div style="font-weight:600;font-size:0.86rem;">${escapeHtml(h.newStatus)}</div>
              <div style="font-size:0.8rem;color:var(--text-secondary);">${escapeHtml(h.note || "")}</div>
              <div style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(formatDate(h.timestamp))}</div>
            </div>
          `
          )
          .join("")}
      </div>
    `;

    setTimeout(() => {
      if (modalMap) {
        modalMap.remove();
        modalMap = null;
      }
      modalMap = createCivicMap("modal-mini-map", [c.latitude, c.longitude], 15);
      renderComplaintMarkers(modalMap, [c]);
    }, 100);

    document.getElementById("authority-update-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const rawDl = document.getElementById("upd-deadline").value;
      const deadlineIso = rawDl ? new Date(rawDl).toISOString() : null;
      try {
        await authorityUpdateComplaint(complaintId, {
          category: document.getElementById("upd-cat").value,
          severity: document.getElementById("upd-sev").value,
          status: document.getElementById("upd-status").value,
          assignedWorkerId: document.getElementById("upd-worker").value || null,
          deadline: deadlineIso,
          note: document.getElementById("upd-note").value.trim(),
        });
        showToast(`Complaint ${complaintId} updated.`, "success");
        modal.classList.remove("open");
        await loadAllData();
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  } catch (err) {
    body.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
}

async function openRtiModal(complaintId) {
  const title = document.getElementById("auth-modal-title");
  const body = document.getElementById("auth-modal-body");
  title.textContent = `RTI Escalation Draft — ${complaintId}`;
  body.innerHTML = `<p style="color:var(--text-muted);">Generating draft...</p>`;
  modal.classList.add("open");

  try {
    const data = await generateRtiDraft(complaintId);
    body.innerHTML = `
      <div class="alert alert-info">${escapeHtml(data.manualSubmissionNotice)}</div>
      <div class="pre-box">${escapeHtml(data.draftText)}</div>
      <div style="display:flex;gap:10px;margin-top:12px;">
        <button id="auth-copy-rti" class="btn btn-primary btn-sm" type="button">Copy Draft</button>
        <button id="auth-dl-rti" class="btn btn-outline btn-sm" type="button">Download .txt</button>
      </div>
    `;
    document.getElementById("auth-copy-rti").addEventListener("click", async () => {
      await navigator.clipboard.writeText(data.draftText);
      showToast("RTI draft copied.", "success");
    });
    document.getElementById("auth-dl-rti").addEventListener("click", () => {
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

bootstrap();

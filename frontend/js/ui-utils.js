/**
 * Shared UI Helpers: Theme Toggle, XSS-safe Escaping, Badges, Toasts, Navbar State
 */

export function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function statusBadge(status, isOverdue = false) {
  const slug = String(status || "Submitted").toLowerCase().replace(/\s+/g, "-");
  const overdueHtml = isOverdue ? ` <span class="badge badge-overdue">OVERDUE</span>` : "";
  return `<span class="badge badge-${escapeHtml(slug)}">${escapeHtml(status || "Submitted")}</span>${overdueHtml}`;
}

export function severityBadge(severity) {
  const slug = String(severity || "Medium").toLowerCase();
  return `<span class="badge sev-${escapeHtml(slug)}">${escapeHtml(severity || "Medium")}</span>`;
}

export function showToast(message, type = "info") {
  let stack = document.getElementById("toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.id = "toast-stack";
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.25s ease";
    setTimeout(() => el.remove(), 260);
  }, 4200);
}

export function initThemeToggle() {
  const saved = localStorage.getItem("ch_theme") || "light";
  document.documentElement.setAttribute("data-theme", saved);

  const btn = document.getElementById("theme-toggle");
  const updateIcon = (theme) => {
    if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
  };
  updateIcon(saved);

  if (btn) {
    btn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("ch_theme", next);
      updateIcon(next);
    });
  }

  const mobileBtn = document.getElementById("mobile-menu-btn");
  const navLinks = document.getElementById("nav-links");
  if (mobileBtn && navLinks) {
    mobileBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
  }
}

export function renderAuthNav(user, onLogout) {
  const slot = document.getElementById("nav-auth-slot");
  if (!slot) return;
  if (!user) {
    slot.innerHTML = `<a class="btn btn-outline btn-sm" href="auth.html">Login / Sign Up</a>`;
    return;
  }
  const dashHref =
    user.role === "authority" || user.role === "admin" || user.role === "worker"
      ? "authority.html"
      : "citizen.html";
  const dashLabel =
    user.role === "authority" || user.role === "admin"
      ? "Authority Console"
      : user.role === "worker"
      ? "Worker Portal"
      : "My Dashboard";

  slot.innerHTML = `
    <a class="btn btn-outline btn-sm" href="${dashHref}">${escapeHtml(dashLabel)}</a>
    <button class="btn btn-sm btn-outline" id="logout-btn" type="button">Logout</button>
  `;
  document.getElementById("logout-btn")?.addEventListener("click", onLogout);
}

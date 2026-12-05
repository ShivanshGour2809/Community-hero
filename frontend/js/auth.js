import { getStoredUser, loginUser, registerCitizen } from "./data-service.js";
import { initThemeToggle, showToast } from "./ui-utils.js";

initThemeToggle();

// Redirect if already signed in
const existing = getStoredUser();
if (existing) {
  window.location.href =
    existing.role === "authority" || existing.role === "admin" || existing.role === "worker"
      ? "authority.html"
      : "citizen.html";
}

const errorBox = document.getElementById("auth-error");
function showError(msg) {
  errorBox.textContent = msg;
  errorBox.style.display = "block";
}
function clearError() {
  errorBox.style.display = "none";
}

// Tab switching
const tabButtons = document.querySelectorAll(".tab-btn");
const panels = {
  "citizen-login": document.getElementById("citizen-login-form"),
  "citizen-signup": document.getElementById("citizen-signup-form"),
  "authority-login": document.getElementById("authority-login-form"),
};

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    clearError();
    tabButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    Object.entries(panels).forEach(([k, el]) => {
      el.classList.toggle("active", k === btn.dataset.tab);
    });
  });
});

// Citizen Login
document.getElementById("citizen-login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError();
  const btn = e.target.querySelector("button[type=submit]");
  btn.disabled = true;
  try {
    const user = await loginUser({
      email: document.getElementById("login-email").value.trim(),
      password: document.getElementById("login-password").value,
    });
    showToast(`Welcome back, ${user.name}!`, "success");
    window.location.href =
      user.role === "authority" || user.role === "admin" || user.role === "worker"
        ? "authority.html"
        : "citizen.html";
  } catch (err) {
    showError(err.message);
  } finally {
    btn.disabled = false;
  }
});

// Citizen Sign Up
document.getElementById("citizen-signup-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError();
  const btn = e.target.querySelector("button[type=submit]");
  btn.disabled = true;
  try {
    const user = await registerCitizen({
      name: document.getElementById("reg-name").value.trim(),
      email: document.getElementById("reg-email").value.trim(),
      mobile: document.getElementById("reg-mobile").value.trim(),
      password: document.getElementById("reg-password").value,
    });
    showToast(`Account created for ${user.name}!`, "success");
    window.location.href = "citizen.html";
  } catch (err) {
    showError(err.message);
  } finally {
    btn.disabled = false;
  }
});

// Authority / Worker Login
document.getElementById("authority-login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError();
  const btn = e.target.querySelector("button[type=submit]");
  btn.disabled = true;
  try {
    const user = await loginUser({
      email: document.getElementById("auth-email").value.trim(),
      password: document.getElementById("auth-password").value,
    });
    if (!["authority", "admin", "worker"].includes(user.role)) {
      showError("This account has Citizen role. Please use Citizen Login or sign in with an official Municipal account.");
      btn.disabled = false;
      return;
    }
    showToast(`Authenticated as ${user.name}`, "success");
    window.location.href = "authority.html";
  } catch (err) {
    showError(err.message);
  } finally {
    btn.disabled = false;
  }
});

document.getElementById("fill-authority-btn")?.addEventListener("click", () => {
  document.getElementById("auth-email").value = "authority@communityhero.gov.in";
  document.getElementById("auth-password").value = "Authority@123";
});

document.getElementById("fill-worker-btn")?.addEventListener("click", () => {
  document.getElementById("auth-email").value = "worker1@communityhero.gov.in";
  document.getElementById("auth-password").value = "Worker@123";
});

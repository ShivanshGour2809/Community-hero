/**
 * Backend API Client (FastAPI REST Wrapper)
 * Attaches a fresh Firebase ID token (when active) or stored Bearer token automatically.
 */

let tokenProvider = null;

export function setTokenProvider(fn) {
  tokenProvider = typeof fn === "function" ? fn : null;
}

export function getStoredToken() {
  return localStorage.getItem("ch_token") || "";
}

export async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  let token = options.token || "";
  if (!token && tokenProvider) {
    try {
      token = (await tokenProvider()) || "";
    } catch {
      token = "";
    }
  }
  if (!token) {
    token = getStoredToken();
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const resp = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = resp.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await resp.json() : await resp.text();

  if (!resp.ok) {
    const detail = (data && data.detail) || (typeof data === "string" ? data : "Request failed");
    throw new Error(detail);
  }
  return data;
}

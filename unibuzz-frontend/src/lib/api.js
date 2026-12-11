const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const API_BASE_URL = (configuredApiUrl || (import.meta.env.PROD ? "/api" : "http://localhost:5000/api")).replace(/\/$/, "");
const TOKEN_STORAGE_KEY = "unibuzz_session_token";

export function getAuthToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function setAuthToken(token) {
  try {
    if (typeof token === "string" && token.trim()) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token.trim());
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
}

export function clearAuthToken() {
  try {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
}

function requireApiUrl() {
  if (import.meta.env.PROD && !API_BASE_URL) {
    throw new Error("Production API URL is not configured. Set VITE_API_URL to the backend API URL.");
  }
  let apiUrl;
  try {
    apiUrl = new URL(API_BASE_URL, window.location.origin);
  } catch {
    throw new Error("VITE_API_URL must be a relative path or absolute backend API URL.");
  }
  if (
    import.meta.env.PROD
    && !API_BASE_URL.startsWith("/")
    && ["localhost", "127.0.0.1", "::1", "0.0.0.0"].includes(apiUrl.hostname)
  ) {
    throw new Error("Production VITE_API_URL cannot point to a local machine.");
  }
  if (apiUrl.pathname === "/" || apiUrl.pathname === "") {
    return `${apiUrl.origin}/api`;
  }
  return API_BASE_URL;
}

let onUnauthorized = () => {};

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

export async function api(path, options = {}) {
  const apiBaseUrl = requireApiUrl();
  const headers = new Headers(options.headers || {});
  const token = getAuthToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`, {
      ...options,
      headers,
      credentials: "include",
      body: options.body instanceof FormData ? options.body : options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new Error("Unable to reach UniBuzz. Check that the backend is running.");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok) {
    if (response.status === 401 && path !== "/auth/login" && path !== "/auth/register") {
      clearAuthToken();
      onUnauthorized({ skipLogoutRequest: true });
    }
    throw new Error(result.message || `Request failed (${response.status})`);
  }
  return result;
}

export function getSocketUrl() {
  const apiUrl = new URL(requireApiUrl(), window.location.origin);
  return `${apiUrl.protocol}//${apiUrl.host}`;
}

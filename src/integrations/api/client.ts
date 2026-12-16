export class ApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly details?: unknown) {
    super(message);
    this.name = "ApiError";
  }
}

// Set VITE_API_URL for browser requests and API_URL for TanStack SSR requests.
const configuredBase = import.meta.env["VITE_API_URL"] || (typeof window === "undefined" ? process.env["API_URL"] : "") || "";
export const apiBaseUrl = configuredBase.replace(/\/+$/, "");

function getApiBase() {
  if (apiBaseUrl) return apiBaseUrl;
  if (import.meta.env.PROD) {
    throw new ApiError("Set VITE_API_URL (browser) and API_URL (server) to the deployed API origin.", 500);
  }
  return typeof window === "undefined" ? "http://127.0.0.1:8000" : window.location.origin;
}

function apiUrl(path: string) {
  const base = getApiBase();
  return `${base}/api/v1${path.startsWith("/") ? path : `/${path}`}`;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (typeof document !== "undefined" && init.method && !["GET", "HEAD", "OPTIONS"].includes(init.method.toUpperCase())) {
    const xsrf = document.cookie.split("; ").find((cookie) => cookie.startsWith("XSRF-TOKEN="))?.slice("XSRF-TOKEN=".length);
    if (xsrf) headers.set("X-XSRF-TOKEN", decodeURIComponent(xsrf));
  }
  const response = await fetch(apiUrl(path), { ...init, headers, credentials: "include", cache: init.cache ?? "no-store" });
  const payload = await response.json().catch(() => null) as { message?: string; error?: string; errors?: unknown } | null;
  if (!response.ok) throw new ApiError(payload?.message || payload?.error || `API request failed (${response.status})`, response.status, payload?.errors);
  return payload as T;
}

export function adminRequest<T>(path: string, init: RequestInit = {}) {
  const method = (init.method || "GET").toUpperCase();
  if (typeof window !== "undefined" && !["GET", "HEAD", "OPTIONS"].includes(method)) {
    return ensureCsrfCookie().then(() => apiRequest<T>(`/admin${path}`, init));
  }
  return apiRequest<T>(`/admin${path}`, init);
}

export async function ensureCsrfCookie() {
  if (typeof window === "undefined") return;
  const base = getApiBase();
  const response = await fetch(`${base}/sanctum/csrf-cookie`, { credentials: "include" });
  if (!response.ok) throw new ApiError("Could not initialize a secure admin session.", response.status);
}

import { adminRequest, apiRequest, ensureCsrfCookie } from "./client";

export type StaffUser = { id: string; email: string; name: string; roles: { role: "admin" | "editor" }[] };
export const authApi = {
  async login(email: string, password: string) { await ensureCsrfCookie(); return apiRequest<{ user: StaffUser }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }); },
  async register(email: string, password: string) { await ensureCsrfCookie(); return apiRequest<{ user: StaffUser }>("/auth/register", { method: "POST", body: JSON.stringify({ email, password }) }); },
  me() { return apiRequest<{ user: StaffUser }>("/auth/me"); },
  logout() { return apiRequest<{ ok: boolean }>("/auth/logout", { method: "POST" }); },
  admin<T>(path: string, init?: RequestInit) { return adminRequest<T>(path, init); },
};

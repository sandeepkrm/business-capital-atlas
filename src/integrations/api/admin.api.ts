import { authApi } from "./auth.api";

export async function adminList<T>(resource: string, query = "") {
  const result = await authApi.admin<{ data: T[] | T | null }>(`/${resource}${query}`);
  return result.data;
}
export async function adminSave<T>(resource: string, row: Record<string, unknown>, id?: string) {
  const path = `/${resource}${id ? `/${encodeURIComponent(id)}` : ""}`;
  const result = await authApi.admin<{ data: T }>(path, { method: id ? "PUT" : "POST", body: JSON.stringify(row) });
  return result.data;
}
export async function adminDelete(resource: string, id: string) {
  return authApi.admin<{ ok: boolean }>(`/${resource}/${encodeURIComponent(id)}`, { method: "DELETE" });
}

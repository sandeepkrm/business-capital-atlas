import { apiRequest } from "./client";
export const cmsApi = {
  site<T>() { return apiRequest<T>("/site"); },
  page<T>(kind: "page" | "post", slug: string) { return apiRequest<{ data: T | null }>(`/pages/${kind}/${encodeURIComponent(slug)}`); },
  posts<T>() { return apiRequest<{ data: T[] }>("/posts"); },
  slugs<T>() { return apiRequest<{ data: T[] }>("/published-slugs"); },
  lenders<T>(product?: string) { return apiRequest<{ data: T[] }>(`/lenders${product ? `?product=${encodeURIComponent(product)}` : ""}`); },
};

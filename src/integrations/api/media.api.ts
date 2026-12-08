import { adminRequest } from "./client";

export async function uploadMedia(file: File): Promise<string> {
  const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
  const form = new FormData();
  form.append("file", file, `${Date.now()}-${safe}`);
  const result = await adminRequest<{ url: string }>("/media", { method: "POST", body: form });
  return result.url;
}

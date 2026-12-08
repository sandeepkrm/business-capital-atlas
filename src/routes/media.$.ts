import { createFileRoute } from "@tanstack/react-router";
import { apiBaseUrl } from "@/integrations/api/client";

// Serves CMS media from the private storage bucket (all files in it are intended to be public site images).
export const Route = createFileRoute("/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!path || path.includes("..")) return new Response("Not found", { status: 404 });
        const apiUrl = process.env["API_URL"] || apiBaseUrl;
        if (!apiUrl) return new Response("Media service is not configured", { status: 503 });
        const response = await fetch(`${apiUrl.replace(/\/+$/, "")}/api/v1/media/${encodeURIComponent(path)}`);
        if (!response.ok) return new Response("Not found", { status: response.status });
        return new Response(response.body, { headers: { "Content-Type": response.headers.get("Content-Type") || "application/octet-stream", "Cache-Control": "public, max-age=86400" } });
      },
    },
  },
});

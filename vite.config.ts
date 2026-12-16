// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv } from "vite";

const env = loadEnv("development", process.cwd(), "");
const apiTarget = env.API_URL || process.env.API_URL || "http://localhost:8000";

export default defineConfig({
  // Poll the file system so edits are always picked up, even when native file
  // events are not delivered (network drives, sandboxes and some Windows setups).
  vite: {
    server: {
      watch: { usePolling: true, interval: 400 },
      // Keep browser API and Sanctum cookie requests same-origin in local dev.
      proxy: {
        "/api": { target: apiTarget, changeOrigin: true },
        "/sanctum": { target: apiTarget, changeOrigin: true },
      },
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});

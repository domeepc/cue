import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The manifest lists every built file so the service worker (public/sw.js) can precache them for offline use.
  build: { target: "es2022", sourcemap: false, manifest: "asset-manifest.json" },
});

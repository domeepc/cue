import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** Names the service worker's cache after the built files, so a new build is a new worker that saves them for offline use. */
const swVersion: Plugin = {
  name: "sw-version",
  apply: "build",
  writeBundle({ dir }) {
    const hash = createHash("sha256");
    for (const f of ["index.html", "asset-manifest.json"]) hash.update(readFileSync(`${dir}/${f}`));
    const sw = readFileSync(`${dir}/sw.js`, "utf8");
    if (!sw.includes("cue-dev")) throw new Error("sw.js has no cue-dev cache name to replace");
    writeFileSync(`${dir}/sw.js`, sw.replace("cue-dev", `cue-${hash.digest("hex").slice(0, 12)}`));
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), swVersion],
  // The manifest lists every built file so the service worker (public/sw.js) can precache them for offline use.
  // Not the default "assets": some browsers hold index.html under those URLs, cached for a year by an earlier deploy.
  build: { assetsDir: "static", target: "es2022", sourcemap: false, manifest: "asset-manifest.json" },
});

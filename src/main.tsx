import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import { LazyMotion, MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { UsageLimit } from "./components/UsageLimit";
import "./index.css";

const url = import.meta.env.VITE_CONVEX_URL as string | undefined;
if (!url) throw new Error("VITE_CONVEX_URL is missing. Run `pnpm dev:convex` once to create .env.local.");
const convex = new ConvexReactClient(url);

// Installed-app support: offline shell. Production only, so dev never serves stale files.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}

// A lazy page from an older deploy is gone from the server; without this the import fails and the app goes blank.
// Reload once for the new build; the 10s guard stops a reload loop when the file truly can't load (offline, outage).
window.addEventListener("vite:preloadError", (e) => {
  const last = Number(sessionStorage.getItem("chunk-reload") ?? 0);
  if (Date.now() - last < 10_000) return;
  sessionStorage.setItem("chunk-reload", String(Date.now()));
  e.preventDefault();
  location.reload();
});

const loadFeatures =() => import("./lib/motion-features").then((m) => m.default);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ConvexAuthProvider client={convex}>
      {/* Respect prefers-reduced-motion: Motion drops transform animations and keeps opacity. */}
      <MotionConfig reducedMotion="user" transition={{ type: "spring", bounce: 0, duration: 0.4 }}>
        <LazyMotion features={loadFeatures} strict>
          {/* App and its header read the viewer outside the page's own boundary: without this one, a failure there blanks the app. */}
          <ErrorBoundary>
            <UsageLimit>
              <App />
            </UsageLimit>
          </ErrorBoundary>
        </LazyMotion>
      </MotionConfig>
    </ConvexAuthProvider>
  </StrictMode>,
);

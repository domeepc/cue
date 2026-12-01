import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import { LazyMotion, MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";

const url = import.meta.env.VITE_CONVEX_URL as string | undefined;
if (!url) throw new Error("VITE_CONVEX_URL is missing. Run `pnpm dev:convex` once to create .env.local.");
const convex = new ConvexReactClient(url);

// Installed-app support: offline shell. Production only, so dev never serves stale files.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}

const loadFeatures = () => import("./lib/motion-features").then((m) => m.default);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ConvexAuthProvider client={convex}>
      {/* Respect prefers-reduced-motion: Motion drops transform animations and keeps opacity. */}
      <MotionConfig reducedMotion="user" transition={{ type: "spring", bounce: 0, duration: 0.4 }}>
        <LazyMotion features={loadFeatures} strict>
          <App />
        </LazyMotion>
      </MotionConfig>
    </ConvexAuthProvider>
  </StrictMode>,
);

import { ConvexHttpClient } from "convex/browser";
import { useSyncExternalStore, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";

let overLimit = false;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/**
 * Asks the backend directly whether it's switched off for passing its usage limits. `vapidKey` reads nothing and can't
 * fail by itself, and a plain request doesn't wait for sign-in, which hangs every query when its refresh fails.
 */
export async function checkLimit() {
  try {
    await new ConvexHttpClient(import.meta.env.VITE_CONVEX_URL).query(api.notify.vapidKey);
  } catch (e) {
    if (!(e instanceof Error) || !e.message.includes("Server Error")) return; // offline, not over the limit
    overLimit = true;
    listeners.forEach((l) => l());
  }
}

// Only with a saved sign-in: signed-out visitors' `viewer` query fails at once (see ErrorBoundary), and each check is a billed call.
if (Object.keys(localStorage).some((k) => k.startsWith("__convexAuthJWT"))) void checkLimit();

/** Swaps the whole app for the sorry page once a check finds the backend is off. */
export function UsageLimit({ children }: { children: ReactNode }) {
  const over = useSyncExternalStore(subscribe, () => overLimit);
  return over ? <ErrorPage overLimit /> : children;
}

/** The full page shown when nothing can be: over the usage limit, or a page that failed to render. */
export function ErrorPage({ overLimit }: { overLimit: boolean }) {
  return (
    <main id="main" className="mx-auto max-w-[1360px] gutter py-24">
      <div role="alert">
        <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">{overLimit ? "Sorry, Cue has reached its usage limit" : "This page couldn’t load"}</h1>
        <p className="mt-3 max-w-md text-ink-2">
          {overLimit
            ? "Too many requests came in, so Cue is paused for now. Everything will work again once the limit resets. Your lists are safe."
            : "Something went wrong on our side. Your lists are safe."}
        </p>
      </div>
      <button type="button" onClick={() => location.reload()} className="press mt-8 h-12 rounded-xl bg-accent px-6 font-semibold text-bg">
        {overLimit ? "Try again" : "Reload"}
      </button>
    </main>
  );
}

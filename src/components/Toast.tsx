import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { errorMessage } from "../lib/format";

type Toast = { id: number; message: string; undo?: () => Promise<unknown>; error?: boolean };

let current: Toast | null = null;
const listeners = new Set<() => void>();
const set = (t: Toast | null) => {
  current = t;
  listeners.forEach((f) => f());
};

/** Shows one message at the bottom of the screen, replacing any before it. Pass `undo` to offer an Undo button. */
export function toast(message: string, undo?: () => Promise<unknown>) {
  set({ id: Date.now(), message, undo });
}

/** A problem the user has to read or act on: stays until dismissed. */
export function toastError(message: string) {
  set({ id: Date.now(), message, error: true });
}

/** Mounted once in App. The live region stays in the page so screen readers hear each new message. */
export function Toaster() {
  const t = useSyncExternalStore(
    (f) => (listeners.add(f), () => listeners.delete(f)),
    () => current,
  );
  // Transform strings, not y/scale shorthands, so the entrance runs on the compositor while the lists re-render.
  // reducedMotion="user" only skips the shorthands, so reduced motion is handled here: only the fade stays.
  const reduce = useReducedMotion();
  const tf = (v: string) => (reduce ? "none" : v);
  // The toast held open while hovered or focused, so Undo can't vanish mid-reach. By id, so a replaced one can't hold the next.
  const [pausedId, setPausedId] = useState<number>();
  const paused = pausedId === t?.id;

  useEffect(() => {
    if (!t || t.error || paused) return;
    // Longer with Undo: keyboard and screen-reader users need time to reach it.
    const timer = setTimeout(() => current?.id === t.id && set(null), t.undo ? 10_000 : 6000);
    return () => clearTimeout(timer);
  }, [t, paused]);

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-50 flex justify-center md:bottom-6"
    >
      {/* Rises in from below; a replacing toast pushes the old one out without waiting. Reduced motion keeps only the fade. */}
      <AnimatePresence mode="popLayout">
        {t && (
          <m.div
            key={t.id}
            initial={{ opacity: 0, transform: tf("translateY(16px) scale(0.96)") }}
            animate={{ opacity: 1, transform: tf("translateY(0px) scale(1)") }}
            exit={{ opacity: 0, transform: tf("translateY(8px) scale(0.98)"), transition: { duration: 0.15 } }}
            onPointerEnter={() => setPausedId(t.id)}
            onPointerLeave={() => setPausedId(undefined)}
            onFocus={() => setPausedId(t.id)}
            onBlur={() => setPausedId(undefined)}
            className="panel pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border border-line-2 py-2 pl-4 pr-2 text-sm shadow-2xl"
          >
            <span className="min-w-0 py-1.5">{t.message}</span>
            {t.undo && (
              <button
                type="button"
                onClick={() => {
                  const undo = t.undo!;
                  set(null);
                  undo().catch((e) => toastError(errorMessage(e)));
                }}
                className="press h-9 shrink-0 rounded-xl px-3 font-semibold text-accent hover:bg-hover"
              >
                Undo
              </button>
            )}
            {(t.undo || t.error) && (
              <button
                type="button"
                onClick={() => set(null)}
                className="press h-9 shrink-0 rounded-xl px-3 font-semibold text-ink-2 hover:bg-hover hover:text-ink"
              >
                Dismiss
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

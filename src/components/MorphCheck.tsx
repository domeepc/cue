import { m } from "motion/react";

// Check and X share one shape (two strokes, same commands), so the path morphs between them.
const CHECK = "M5 12.5L9.5 17M9.5 17L19 7";
const X = "M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5";

/** A check that turns into an X while `undo` is on (the parent's hover): "click to take it back". */
export function MorphCheck({ undo, size = 18 }: { undo: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <m.path
        fill="none"
        stroke="currentColor"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={false}
        animate={{ d: undo ? X : CHECK }}
        transition={{ type: "spring", bounce: 0.3, duration: 0.4 }}
      />
    </svg>
  );
}

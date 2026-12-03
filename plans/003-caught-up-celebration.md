# 003 — Mark the moment a show is finished

- **Status**: TODO
- **Commit**: f296119 (working tree had uncommitted changes in 12 files when written; line numbers are from that tree)
- **Severity**: LOW
- **Category**: Missed opportunities (delight, rare moment)
- **Estimated scope**: 1 file, ~20 lines

## Problem

On the show page, marking the last episode flips the progress card's heading from "Up next · Season X · Episode Y" to
"All caught up · Every episode watched" instantly. Finishing a series is rare and emotional, and it's the one moment
on this screen that deserves a small celebration.

```tsx
// src/components/ShowDetails.tsx:429-436 — current (inside Progress)
<div className="px-1 pt-1">
  <p className={cn("text-xs font-semibold uppercase tracking-[0.08em]", next ? "text-accent" : "text-done")}>
    {!next ? "All caught up" : seen === 0 ? "Start watching" : "Up next"}
  </p>
  <p className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em]">
    {next ? `Season ${next.season} · Episode ${next.episode}` : "Every episode watched"}
  </p>
</div>
```

```tsx
// src/components/ShowDetails.tsx:394-399 — current order inside Progress: early return, then the values
if (isLoading) return null;

const seasons = show.seasons ?? [];
const total = seasons.reduce((a, b) => a + b, 0);
const seen = entry ? watched(entry, seasons) : 0;
const next = entry ? nextEpisode(entry, seasons) : null;
```

## Target

- **Only** when the show goes from "has a next episode" to "caught up" **during the session**, the heading block
  animates from `opacity: 0, transform: "scale(0.95)"` to settled with spring
  `{ type: "spring", duration: 0.5, bounce: 0.25 }` and `transformOrigin: "left center"`.
- No animation on page load, even if the show is already finished, while the entry is still loading, when going back
  from caught-up to an episode, or for movies.
- **Reduced motion**: opacity only, `{ duration: 0.2 }`.
- The progress bar's own fill animation (it already turns green) is unchanged.

## Repo conventions to follow

- Use `m` and `useReducedMotion` from `"motion/react"` (`LazyMotion strict`, `src/main.tsx:24-25`). Write the
  transform as a string and branch it on `reduce` yourself, because `MotionConfig reducedMotion="user"` only skips
  shorthands. Exemplar: `src/components/Toast.tsx:25-28`.

## Steps

1. **Imports in `src/components/ShowDetails.tsx`**: add `useRef` to the `react` import, and add
   `import { m, useReducedMotion } from "motion/react";`.

2. **In `Progress`**, move the four `const seasons … const next …` lines from **after**
   `if (isLoading) return null;` to **before** it. They are pure values. Then, still before the early return, add:

   ```tsx
   const reduce = useReducedMotion();
   const caughtUp = !!entry && show.type === "tv" && seasons.length > 0 && !next;
   // Last value seen while an entry existed; undefined until then, so page loads never celebrate.
   const wasCaughtUp = useRef<boolean | undefined>(undefined);
   const justFinished = caughtUp && wasCaughtUp.current === false;
   useEffect(() => {
     if (entry) wasCaughtUp.current = caughtUp;
   }, [entry, caughtUp]);
   ```

3. **Replace the heading `<div className="px-1 pt-1">` … `</div>`** quoted in **Problem** with an `m.div`. Keep both
   `<p>` children exactly as they are:

   ```tsx
   <m.div
     key={caughtUp ? "done" : "next"}
     className="px-1 pt-1"
     style={{ transformOrigin: "left center" }}
     initial={justFinished ? { opacity: 0, transform: reduce ? "none" : "scale(0.95)" } : false}
     animate={{ opacity: 1, transform: reduce ? "none" : "scale(1)" }}
     transition={reduce ? { duration: 0.2 } : { type: "spring", duration: 0.5, bounce: 0.25 }}
   >
     {/* the two existing <p> elements, unchanged */}
   </m.div>
   ```

## Boundaries

- Only `Progress` in `src/components/ShowDetails.tsx`. Do NOT touch the buttons, progress bar, status control, rating
  or the episode list.
- Do NOT add confetti, sounds or extra elements. The text block is the only thing that moves.
- If a quoted line doesn't match, STOP and report.

## Verification

- **Mechanical**: `pnpm typecheck` passes, `pnpm test` passes (48 tests), and `pnpm build` succeeds.
- **Feel check** (`pnpm dev`, a TV show on a list with one episode left):
  - Click "Mark S… E… watched" for the last episode: "All caught up / Every episode watched" pops in with a small,
    soft bounce from its left edge, while the bar fills and turns green.
  - Reload the page: the finished state shows with **no** animation.
  - Untick an episode (back to "Up next"): no bounce. Then finish it again: it bounces again.
  - A movie page: nothing changes.
  - DevTools → Animations panel at 10%: the overshoot is subtle (under about 3%) and settles without wobbling.
  - DevTools → Rendering → `prefers-reduced-motion: reduce`: a plain 200ms fade-in, no scale.
- **Done when**: the bounce plays only when finishing a show during the session.

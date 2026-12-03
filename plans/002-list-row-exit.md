# 002 — Let list rows leave (and return) instead of vanishing

- **Status**: TODO
- **Commit**: f296119 (working tree had uncommitted changes in 12 files when written; line numbers are from that tree)
- **Severity**: MEDIUM
- **Category**: Missed opportunities (preventing a jarring change)
- **Estimated scope**: 2 files, ~25 lines

## Problem

On the Lists page, changing a show's status or removing it makes its row disappear from the current tab instantly,
and every row below jumps up. A row brought back by the toast's Undo pops in the same way.

```tsx
// src/pages/Lists.tsx:391 — current (inside ListView, the rows container is `#list-rows` at line ~373)
rows.map((e) => <Row key={e._id} entry={e} onOpen={() => navigate(`/show/${e.showId}`)} />)
```

`rows` is filtered by the active tab or the search (`src/pages/Lists.tsx:245-248`):

```tsx
const active = tab ?? "watching";
const q = query.trim().toLowerCase();
const rows = entries?.filter((e) => (q ? e.show?.title.toLowerCase().includes(q) : e.status === active)) ?? [];
```

Motion is loaded lazily with only `domAnimation` (`src/lib/motion-features.ts`), which has **no layout animations**.

## Target

- **Exit** (row leaves the current tab): `opacity: 0`, `transform: "scale(0.97)"`, **150ms**,
  ease `[0.2, 0.8, 0.2, 1]` (the repo's `--ease-out-soft`).
- **Rows below**: slide up into the gap with `layout="position"`, spring `{ type: "spring", duration: 0.25, bounce: 0 }`.
- **Enter** (row restored by Undo): from `opacity: 0`, `transform: "scale(0.97)"` to settled, **200ms**,
  ease `[0.2, 0.8, 0.2, 1]`.
- **No animation** when switching tabs, typing in the search or loading the page: those swap the whole list and must
  stay instant.
- **Reduced motion**: opacity only. No scale and no layout slide.

## Repo conventions to follow

- Motion imports come from `"motion/react"` and use `m` (not `motion`), because of `LazyMotion strict`
  (`src/main.tsx:24-25`). Exemplar: `src/components/Toast.tsx` (`AnimatePresence`, `m.div`, `useReducedMotion`).
- Transforms are written as **strings** (`transform: "scale(0.97)"`), not the `scale`/`y` shorthands, and reduced
  motion is handled by hand with `useReducedMotion()`. That's because the app's `MotionConfig reducedMotion="user"` only
  skips the shorthands. Exemplar: `src/components/Toast.tsx:25-28` (`const tf = (v: string) => (reduce ? "none" : v)`).

## Steps

1. **`src/lib/motion-features.ts`**: switch to `domMax`, which adds layout animations, and update the comment:

   ```ts
   // Loaded after first paint by LazyMotion. domMax: domAnimation plus layout animations (Lists rows slide into gaps).
   export { domMax as default } from "motion/react";
   ```

2. **`src/pages/Lists.tsx`**: add `import { AnimatePresence, m, useReducedMotion } from "motion/react";`.

3. **`src/pages/Lists.tsx`**, in `ListView` with the other hooks near line 233 (before any early return), add:

   ```tsx
   const reduce = useReducedMotion();
   const rowFx = (v: string) => (reduce ? "none" : v);
   ```

4. **`src/pages/Lists.tsx:391`**: replace `rows.map(...)` with:

   ```tsx
   // Keyed by tab and search so switching them swaps the list instantly; only rows leaving or returning animate.
   <AnimatePresence key={q ? `search:${q}` : active} initial={false} mode="popLayout">
     {rows.map((e) => (
       <m.div
         key={e._id}
         layout={reduce ? false : "position"}
         initial={{ opacity: 0, transform: rowFx("scale(0.97)") }}
         animate={{ opacity: 1, transform: rowFx("scale(1)"), transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] } }}
         exit={{ opacity: 0, transform: rowFx("scale(0.97)"), transition: { duration: 0.15, ease: [0.2, 0.8, 0.2, 1] } }}
         transition={{ layout: { type: "spring", duration: 0.25, bounce: 0 } }}
       >
         <Row entry={e} onOpen={() => navigate(`/show/${e.showId}`)} />
       </m.div>
     ))}
   </AnimatePresence>
   ```

   `Row` loses its `key`, which moves to `m.div`. The parent `#list-rows` keeps `flex flex-col gap-2.5`; each `m.div`
   is now the flex child.

## Boundaries

- Only `src/lib/motion-features.ts` and the rows rendering in `src/pages/Lists.tsx`. Do NOT touch `Row`, the tabs,
  the search, the skeletons or the empty states.
- Removing the **last** row in a tab swaps to the empty-state branch, so that row disappears without an exit. That is
  accepted. Do not restructure the branches to animate it.
- Do NOT add dependencies.
- If a quoted line doesn't match, STOP and report.

## Verification

- **Mechanical**: `pnpm typecheck` passes, `pnpm test` passes (48 tests), and `pnpm build` succeeds. Note the main
  bundle size before and after. `domMax` should add roughly 10 kB gzipped to the lazily loaded features chunk; report
  the real number.
- **Feel check** (`pnpm dev`, a list with 4+ shows in "Watching"):
  - Change one row's status (or remove it): it fades and shrinks slightly in about 150ms, and the rows below slide up
    smoothly with no overshoot.
  - Press Undo on the toast: the row fades back in place and the rows below slide down.
  - Switch status tabs and type in the list search: rows swap **instantly**, with no exits or entrances.
  - First load of the page: no row animates in.
  - DevTools → Animations panel at 10%: exit and slide play together and nothing overlaps or jumps at the end.
  - DevTools → Rendering → `prefers-reduced-motion: reduce`: rows only fade; nothing scales or slides.
  - **On a real mid-range phone** (remote debugging, Performance recording): change a status and confirm the slide
    doesn't drop frames while the change saves. Layout animations run on the main thread. If it janks, report it
    instead of tuning.
- **Done when**: status changes, removals and undos animate; tab switches, search and page loads do not.

# 004 — Cross-fade the plus/minus icon on the Add/Remove list button

- **Status**: TODO
- **Commit**: f296119 (working tree had uncommitted changes in 12 files when written; line numbers are from that tree)
- **Severity**: LOW
- **Category**: Missed opportunities (state indication)
- **Estimated scope**: 1 file, ~15 lines

## Problem

On the show page, the button next to the title switches between "Add to {list}" (amber, plus icon) and
"Remove from {list}" (red, minus icon). The icon, color and label all swap in one frame, so the state change is hard
to notice.

```tsx
// src/components/ShowDetails.tsx:327-335 — current (inside ListActions)
className={cn(
  "press relative isolate inline-flex h-10 items-center gap-2 rounded-full pl-3 pr-4 text-sm font-semibold",
  entry ? "frosted-danger text-danger hover:bg-danger/25" : "frosted-accent text-accent hover:bg-accent/25",
)}
>
  <LiquidGlass />
  <Icon name={entry ? "minus" : "add"} size={18} />
  {entry ? "Remove from" : "Add to"} {listName}
</button>
```

`ListActions` has an early return after its hooks: `if (isLoading) return null;` (line ~310).

## Target

- **Only the icon animates**. The outgoing and incoming icons cross-fade between
  `opacity: 0, transform: "scale(0.25)", filter: "blur(4px)"` and `opacity: 1, transform: "scale(1)", filter: "blur(0px)"`
  over **200ms**, ease `[0.2, 0.8, 0.2, 1]` (the repo's `--ease-out-soft`). Both icons overlap in place
  (`mode="popLayout"`).
- The label text and the button color keep switching instantly.
- No animation on page load.
- **Reduced motion**: opacity only, with no scale and no blur.

## Repo conventions to follow

- `m`, `AnimatePresence` and `useReducedMotion` come from `"motion/react"` (`LazyMotion strict`,
  `src/main.tsx:24-25`). Transforms are strings branched on `reduce`. Exemplar: `src/components/Toast.tsx:25-28` and
  `:44-46`.
- Blur stays well under 20px (4px), so it's cheap enough to animate.

## Steps

1. **Imports in `src/components/ShowDetails.tsx`**: ensure `import { AnimatePresence, m, useReducedMotion } from "motion/react";`
   (plan 003 may already have added `m` and `useReducedMotion`; merge the names into one import).

2. **In `ListActions`**, with the other hooks and **before** `if (isLoading) return null;`, add:

   ```tsx
   const reduce = useReducedMotion();
   const iconHidden = { opacity: 0, transform: reduce ? "none" : "scale(0.25)", filter: reduce ? "none" : "blur(4px)" };
   ```

3. **Replace** `<Icon name={entry ? "minus" : "add"} size={18} />` with:

   ```tsx
   <AnimatePresence mode="popLayout" initial={false}>
     <m.span
       key={entry ? "minus" : "add"}
       className="flex"
       initial={iconHidden}
       animate={{ opacity: 1, transform: reduce ? "none" : "scale(1)", filter: reduce ? "none" : "blur(0px)" }}
       exit={iconHidden}
       transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
     >
       <Icon name={entry ? "minus" : "add"} size={18} />
     </m.span>
   </AnimatePresence>
   ```

   The button already has `relative isolate`, so the popped-out exiting icon stays anchored inside it.

## Boundaries

- Only the icon inside the Add/Remove button in `ListActions`. Do NOT touch `<LiquidGlass />`, the label, the button
  classes, the list or shared-list pickers, or the error message.
- Do NOT animate the button's width or color.
- If a quoted line doesn't match, STOP and report.

## Verification

- **Mechanical**: `pnpm typecheck` passes, `pnpm test` passes (48 tests), and `pnpm build` succeeds.
- **Feel check** (`pnpm dev`, a show page):
  - Click "Add to Watchlist": the plus shrinks and blurs out while the minus grows in, in about 200ms, in the same
    spot. Click "Remove from Watchlist": the reverse.
  - Click quickly several times (Add/Remove/Add): the icon never jumps out of the button or leaves a ghost behind.
  - Page load: the icon appears with no animation.
  - DevTools → Animations panel at 10%: the two icons overlap mid-way and neither shifts sideways.
  - DevTools → Rendering → `prefers-reduced-motion: reduce`: a plain cross-fade, no scale and no blur.
- **Done when**: only the icon animates, on toggle only, and reduced motion leaves only the fade.

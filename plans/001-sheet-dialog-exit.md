# 001 — Animate the sheet dialogs out the way they came in

- **Status**: TODO
- **Commit**: f296119 (working tree had uncommitted changes in 12 files when written; line numbers are from that tree)
- **Severity**: MEDIUM
- **Category**: Missed opportunities (spatial consistency)
- **Estimated scope**: 1 new file, 3 edited files, ~45 lines

## Problem

The two `.sheet-dialog` dialogs (`ConfirmDialog`, `SignInDialog`) animate in but vanish instantly, because the native
`HTMLDialogElement.close()` is instant. The backdrop also appears and disappears with no fade.

```css
/* src/index.css:236 — current: entrance only */
dialog.sheet-dialog[open] {
  animation: dialog-in 220ms var(--ease-out-soft);
}
/* src/index.css:390 — current */
@keyframes dialog-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.98);
  }
}
```

```tsx
// src/components/ConfirmDialog.tsx:29 — after a successful confirm
dialog.current?.close();
// src/components/ConfirmDialog.tsx:60 — Cancel button
onClick={() => dialog.current?.close()}
// src/components/SignInDialog.tsx:11 — used by the Terms/Privacy links (lines 153, 157)
const closeDialog = (e: { currentTarget: Element }) => e.currentTarget.closest("dialog")?.close();
// src/components/SignInDialog.tsx:54 — after a successful sign-in
dialog?.close();
// src/components/SignInDialog.tsx:87 — the X button
onClick={(e) => e.currentTarget.closest("dialog")?.close()}
```

Esc also closes both dialogs instantly; neither has an `onCancel` handler.

## Target

- **Exit**: the dialog fades and settles down slightly over **150ms** with the repo's ease-out token
  `var(--ease-out-soft)` (`cubic-bezier(0.2, 0.8, 0.2, 1)`). Its backdrop fades out over the same 150ms.
- **Entrance**: unchanged, plus a backdrop fade-in of **220ms** `var(--ease-out-soft)`, matching the dialog.
- **Reduced motion**: no movement. The closing dialog and its backdrop still fade (opacity only, 150ms), because the
  close only completes when that animation ends.

```css
@keyframes dialog-out {
  to {
    opacity: 0;
    transform: translateY(4px) scale(0.98);
  }
}
```

## Repo conventions to follow

- The phone search drawer already does this. Exemplar: `src/components/Header.tsx:321-335` adds a `.closing` class,
  waits for `animationend` on the dialog itself, then calls `close()`. Its CSS is at `src/index.css:264-269`
  (`dialog.search-sheet.closing`). Imitate that pattern, but do **not** copy its `cubic-bezier(0.4, 0, 1, 1)` ease-in
  curve: exits use ease-out here.
- Esc handling exemplar: `src/components/Header.tsx:346-349`:
  `onCancel={(e) => { e.preventDefault(); close(); }}`.
- Easing token: `--ease-out-soft` in `src/index.css` `@theme` block. Existing keyframes `fade-in` and `fade-out`
  (`src/index.css` ~line 380) animate opacity only. Reuse them.

## Steps

1. **Create `src/lib/dialog.ts`** with exactly:

   ```ts
   /**
    * Close a .sheet-dialog with its exit animation (the native close() is instant): add .closing, close on its
    * animationend. The timer is a fallback so the dialog can never get stuck open if the animation doesn't run.
    */
   export function closeSheet(d: HTMLDialogElement | null | undefined) {
     if (!d?.open || d.classList.contains("closing")) return;
     const finish = () => {
       d.removeEventListener("animationend", onEnd);
       clearTimeout(timer);
       if (!d.classList.contains("closing")) return; // already closed another way (e.g. a second Esc)
       d.classList.remove("closing");
       d.close();
     };
     const onEnd = (e: AnimationEvent) => e.target === d && finish();
     const timer = setTimeout(finish, 400);
     d.addEventListener("animationend", onEnd);
     d.classList.add("closing");
   }
   ```

2. **`src/index.css`**, directly after the `dialog.sheet-dialog[open] { … }` rule (line ~236), add:

   ```css
   dialog.sheet-dialog[open]::backdrop {
     animation: fade-in 220ms var(--ease-out-soft);
   }
   /* Closing (Cancel, X, Esc, after confirming): settle down and fade, then closeSheet() calls close(). */
   dialog.sheet-dialog.closing {
     animation: dialog-out 150ms var(--ease-out-soft) forwards;
   }
   dialog.sheet-dialog.closing::backdrop {
     animation: fade-out 150ms var(--ease-out-soft) forwards;
   }
   ```

   The `.closing` rule must come **after** the `[open]` rule: both have the same specificity and the dialog keeps its
   `open` attribute while closing.

3. **`src/index.css`**, next to `@keyframes dialog-in`, add the `@keyframes dialog-out` block from **Target**.

4. **`src/index.css`**, inside `@media (prefers-reduced-motion: reduce)`, after the rule that sets
   `dialog.sheet-dialog[open] … { animation: none; }`, add:

   ```css
   /* Still fade on close: closeSheet() waits for this animation to end. */
   dialog.sheet-dialog.closing,
   dialog.sheet-dialog.closing::backdrop {
     animation: fade-out 150ms ease-out forwards;
   }
   ```

   Without this, the reduced-motion `animation: none` wins and the dialog only closes after the 400ms fallback.

5. **`src/components/ConfirmDialog.tsx`**:
   - `import { closeSheet } from "../lib/dialog";`
   - Line 29: `dialog.current?.close();` → `closeSheet(dialog.current);`
   - Line 60: `onClick={() => dialog.current?.close()}` → `onClick={() => closeSheet(dialog.current)}`
   - On the `<dialog>` element, replace `onClose={() => setError(undefined)}` with:

     ```tsx
     onClose={(e) => {
       e.currentTarget.classList.remove("closing"); // closed another way mid-exit
       setError(undefined);
     }}
     onCancel={(e) => {
       e.preventDefault(); // Esc: animate out like Cancel
       closeSheet(e.currentTarget);
     }}
     ```

6. **`src/components/SignInDialog.tsx`**:
   - `import { closeSheet } from "../lib/dialog";`
   - Line 11: `const closeDialog = (e: { currentTarget: Element }) => closeSheet(e.currentTarget.closest("dialog"));`
   - Line 54: `dialog?.close();` → `closeSheet(dialog);`
   - Line 87: `onClick={(e) => e.currentTarget.closest("dialog")?.close()}` → `onClick={closeDialog}`
   - On the `<dialog>` element (line ~70), add the same `onCancel` as step 5. If it already has an `onClose`, add
     `e.currentTarget.classList.remove("closing");` as its first line; if not, add
     `onClose={(e) => e.currentTarget.classList.remove("closing")}`.

## Boundaries

- Do NOT touch the search drawer (`dialog.search-sheet`, `SearchDrawer` in `Header.tsx`), `SharePanel` or any other
  `<dialog>` that does not have the `sheet-dialog` class.
- Do NOT change `dialog-in`, durations of existing animations, or any markup besides the props listed.
- Do NOT add dependencies.
- If a quoted line doesn't match what you find, STOP and report instead of improvising.

## Verification

- **Mechanical**: `pnpm typecheck` passes, `pnpm test` passes (48 tests), and `pnpm build` succeeds.
- **Feel check** (`pnpm dev`):
  - Lists page → a list's delete action opens the confirm dialog. Press Cancel: the dialog settles down and fades in
    about 150ms and the backdrop fades with it. Nothing snaps.
  - Open it again and press Esc: same exit. Press Esc twice quickly: it closes and nothing is left stuck or half-faded.
    Reopen it and confirm it opens normally (no instant re-close).
  - Header → Sign in. Close with the X, with Esc, and through the Terms link: each animates out.
  - DevTools → Animations panel at 10%: the exit starts fast and eases out (no slow start). The backdrop never stays
    visible after the dialog is gone.
  - DevTools → Rendering → emulate `prefers-reduced-motion: reduce`: the dialog fades without moving and still closes
    within about 150ms (not 400ms).
- **Done when**: every close path of both dialogs animates out, Esc included, and no path can leave a dialog open.

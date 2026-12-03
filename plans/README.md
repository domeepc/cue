# Animation plans

Written by `improve-animations` from the `find-animation-opportunities` sweep. Each plan is self-contained: hand one
file to any agent, or run `improve-animations execute plans/NNN-….md`.

| # | Plan | Severity | Status |
| --- | --- | --- | --- |
| 001 | [Animate the sheet dialogs out the way they came in](001-sheet-dialog-exit.md) | MEDIUM | TODO |
| 002 | [Let list rows leave (and return) instead of vanishing](002-list-row-exit.md) | MEDIUM | TODO |
| 003 | [Mark the moment a show is finished](003-caught-up-celebration.md) | LOW | TODO |
| 004 | [Cross-fade the plus/minus icon on the Add/Remove list button](004-list-button-icon-swap.md) | LOW | TODO |

## Recommended order

1. **001**: highest value for the effort; it reuses the search drawer's existing exit pattern.
2. **002**: switches Motion's lazy features from `domAnimation` to `domMax` (a slightly bigger chunk). Needs a
   recording on a real phone.
3. **003**, then **004**: both edit `src/components/ShowDetails.tsx` and both add a `motion/react` import. Run them one
   after the other, not in parallel, and merge the import lines.

## Dependencies

- 001 and 002 are independent of each other and of 003/004.
- 003 and 004 touch the same file (different components). Run them sequentially to avoid conflicts.
- All plans were written against commit `f296119` plus uncommitted changes in 12 files. Commit or stash those first,
  so the line numbers in the plans still match.

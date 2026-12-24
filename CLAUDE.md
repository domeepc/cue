<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->

## Model roles

Work directly by default. A subagent has to re-read what it needs and you then
read its report, so use one only for a large piece of work that separates
cleanly, such as a wide multi-file investigation or an independent module. Keep
planning, small edits and review in the main session.

When you do delegate, choose the model with the Agent tool's `model` parameter:

- **Haiku** for wide, read-only mapping of how files and functions relate.
- **Sonnet** for implementing a settled plan, with its tests, types and docs. If
  the plan doesn't fit the code, it reports back and doesn't redesign.

Before a change that spans several files, look up how they relate in the
knowledge graph in `graphify-out/`:

   - `graphify query "<question>"` for broad context around a topic
   - `graphify path "A" "B"` for how two symbols or files connect
   - `graphify explain "X"` for a node and its neighbours
   - `grep -o` with a short, bounded pattern on `graphify-out/graph.json` for exact
     node ids, `source_file` and edges (the file is a single line of over 700 KB, so
     plain `grep` prints all of it)
   - `graphify-out/GRAPH_REPORT.md` for communities, god nodes and bridges
   If the graph is stale after code changes, run `graphify update .` (no LLM needed).

## Code style

- **DRY.** Before writing a helper, search for an existing one (`src/lib/`,
  `src/components/`, `convex/`) and reuse it. When the same logic shows up a
  second time, move it into one shared function and don't copy it.
- **KISS.** Pick the simplest solution that fully works. Prefer plain
  functions and the platform or existing libraries over new abstractions,
  wrappers or clever one-liners that are hard to read.
- **YAGNI.** Build only what the task needs now. No options, config,
  extension points or "for later" code until something actually needs them.
- **Return early.** Handle guards, errors and empty cases first with
  `return`, `continue` or `throw`, so the main path stays flat. Avoid
  `else` after a `return`. Keep nesting to two levels where possible.

  ```ts
  // Prefer
  if (!user) return null;
  if (!show) throw new Error("Show not found");
  return render(user, show);

  // Avoid
  if (user) {
    if (show) {
      return render(user, show);
    } else {
      throw new Error("Show not found");
    }
  }
  return null;
  ```

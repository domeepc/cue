<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->

## Model roles

Split work across three models. Use the Agent tool's `model` parameter for each role.

1. **Haiku: map connections.** Before changing code, a Haiku agent looks up how
   the affected files relate, using the knowledge graph in `graphify-out/`.
   It reports which files, functions and edges are involved, and changes no code.
   - `graphify query "<question>"` for broad context around a topic
   - `graphify path "A" "B"` for how two symbols or files connect
   - `graphify explain "X"` for a node and its neighbours
   - `grep` on `graphify-out/graph.json` for exact node ids, `source_file` and edges
   - `graphify-out/GRAPH_REPORT.md` for communities, god nodes and bridges
   If the graph is stale after code changes, run `graphify update .` (no LLM needed).
2. **Opus: advise.** Opus reads Haiku's map and decides the approach: what to
   change, where, and why, including edge cases and the risks it sees.
   Opus plans and reviews. It does not write the implementation.
3. **Sonnet: implement.** Sonnet writes the code Opus planned, plus the
   supporting work: comments, tests, types and doc updates. If the plan doesn't
   fit what Sonnet finds in the code, it reports back to Opus and doesn't make
   up its own design.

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

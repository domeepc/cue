import { expect, test } from "vitest";
import type { Doc, Id } from "../convex/_generated/dataModel";
import { applyUpdate } from "../src/lib/hooks";

test("applyUpdate changes the show on every list, and nothing else", () => {
  const entry = (id: string, showId: string) => ({ _id: id, showId, status: "watching", season: 2, episode: 3, rating: 8 }) as Doc<"entries">;
  const all = [entry("a", "s1"), entry("b", "s1"), entry("c", "s2")];
  const entryId = "a" as Id<"entries">;
  const brief = (es: Doc<"entries">[]) => es.map((e) => [e.status, e.season, e.episode, e.rating]);

  expect(brief(applyUpdate(all, { entryId, episode: 4 }))).toEqual([["watching", 2, 4, 8], ["watching", 2, 4, 8], ["watching", 2, 3, 8]]);
  expect(brief(applyUpdate(all, { entryId, status: "want" }))[1]).toEqual(["want", 1, 0, 8]);
  expect(brief(applyUpdate(all, { entryId, rating: null }))[0]).toEqual(["watching", 2, 3, undefined]);
  expect(applyUpdate(all, { entryId: "gone" as Id<"entries">, episode: 9 })).toEqual(all);
});

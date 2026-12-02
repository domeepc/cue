import assert from "node:assert/strict";
import { test } from "vitest";
import { persona, type PersonaStats } from "../src/lib/persona.ts";

const base: PersonaStats = {
  tracked: 6,
  episodes: 40,
  finishedSeries: 1,
  finishedFilms: 1,
  dropped: 1,
  watching: 2,
  rated: 0,
  avgRating: null,
  genreCount: 4,
  decade: "2010s",
  topGenres: [{ label: "Drama", count: 2 }],
};
const title = (p: Partial<PersonaStats>) => persona({ ...base, ...p }).title;

test("falls back to Comfort Watcher", () => {
  assert.equal(title({}), "Comfort Watcher");
});

test("rating personalities need at least 3 rated shows", () => {
  assert.equal(title({ rated: 2, avgRating: 4 }), "Comfort Watcher");
  assert.equal(title({ rated: 3, avgRating: 4 }), "Tough Critic");
  assert.equal(title({ rated: 3, avgRating: 9 }), "Big Softie");
});

test("the most specific personality wins", () => {
  assert.equal(title({ episodes: 320, rated: 5, avgRating: 4 }), "Binge Wizard");
  assert.equal(title({ decade: "1990s" }), "Time Traveller");
  assert.equal(title({ decade: "1990s", tracked: 3 }), "Comfort Watcher"); // too few shows to call it an era
  assert.equal(title({ finishedSeries: 3, finishedFilms: 3, dropped: 0 }), "Completionist");
  assert.equal(title({ watching: 6 }), "Plate Spinner");
  assert.equal(title({ dropped: 4 }), "Quick Quitter");
  assert.equal(title({ genreCount: 9 }), "Genre Hopper");
});

test("a clear favourite genre gets its own personality", () => {
  assert.equal(title({ topGenres: [{ label: "Horror", count: 3 }] }), "Fearless Viewer");
  assert.equal(title({ topGenres: [{ label: "Horror", count: 3 }], tracked: 12 }), "Comfort Watcher"); // not a third of the list
  assert.equal(title({ topGenres: [{ label: "Drama", count: 5 }] }), "Comfort Watcher"); // no Drama personality
});

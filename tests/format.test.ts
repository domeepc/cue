import assert from "node:assert/strict";
import { test } from "vitest";
import { nextEpisode, project, watched } from "../src/lib/format.ts";

const seasons = [10, 8];

test("watched counts earlier seasons plus current episode", () => {
  assert.equal(watched({ status: "watching", season: 1, episode: 0 }, seasons), 0);
  assert.equal(watched({ status: "watching", season: 2, episode: 4 }, seasons), 14);
  assert.equal(watched({ status: "finished", season: 1, episode: 0 }, seasons), 18);
  assert.equal(watched({ status: "watching", season: 9, episode: 99 }, seasons), 18);
  assert.equal(watched({ status: "watching", season: 1, episode: 3 }, undefined), 0);
});

test("nextEpisode rolls into the next season and stops at the end", () => {
  assert.deepEqual(nextEpisode({ season: 1, episode: 9 }, seasons), { season: 1, episode: 10 });
  assert.deepEqual(nextEpisode({ season: 1, episode: 10 }, seasons), { season: 2, episode: 1 });
  assert.equal(nextEpisode({ season: 2, episode: 8 }, seasons), null);
});

test("project matches Apple's sample values", () => {
  assert.equal(Math.round(project(1000)), 499);
  assert.equal(project(0), 0);
});

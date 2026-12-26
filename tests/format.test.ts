import assert from "node:assert/strict";
import { test } from "vitest";
import { formatDate, isOverLimit, lastAired, nextEpisode, releaseBadge, releaseNote, unaired } from "../src/lib/format.ts";
import { episodesWatched } from "../convex/tmdbMap.ts";

const seasons = [10, 8];

test("episodesWatched counts earlier seasons plus current episode", () => {
  assert.equal(episodesWatched({ status: "watching", season: 1, episode: 0 }, seasons), 0);
  assert.equal(episodesWatched({ status: "watching", season: 2, episode: 4 }, seasons), 14);
  assert.equal(episodesWatched({ status: "finished", season: 1, episode: 0 }, seasons), 18);
  assert.equal(episodesWatched({ status: "watching", season: 9, episode: 99 }, seasons), 18);
  assert.equal(episodesWatched({ status: "watching", season: 1, episode: 3 }, undefined), 0);
});

test("nextEpisode rolls into the next season and stops at the end", () => {
  assert.deepEqual(nextEpisode({ season: 1, episode: 9 }, seasons), { season: 1, episode: 10 });
  assert.deepEqual(nextEpisode({ season: 1, episode: 10 }, seasons), { season: 2, episode: 1 });
  assert.equal(nextEpisode({ season: 2, episode: 8 }, seasons), null);
});

test("releaseBadge: new, upcoming, and a later season's S-number", () => {
  const today = "2026-12-02";
  const label = (s: Parameters<typeof releaseBadge>[0]) => releaseBadge(s, today)?.label ?? null;
  assert.equal(label({ type: "movie", releaseDate: "2026-11-20" }), "New");
  assert.equal(label({ type: "movie", releaseDate: "2026-10-01" }), null);
  assert.equal(label({ type: "movie", releaseDate: "2027-01-15" }), "Upcoming");
  assert.equal(label({ type: "movie" }), null);
  assert.equal(label({ type: "tv", releaseDate: "2027-03-01", latestSeason: { n: 1, airDate: "2027-03-01" } }), "Upcoming");
  assert.equal(label({ type: "tv", latestSeason: { n: 1 } }), "Upcoming");
  assert.equal(label({ type: "tv", releaseDate: "2019-01-01", latestSeason: { n: 3, airDate: "2027-02-01" } }), "S3 soon");
  assert.equal(label({ type: "tv", releaseDate: "2019-01-01", latestSeason: { n: 3 } }), "S3 soon");
  assert.equal(label({ type: "tv", releaseDate: "2019-01-01", latestSeason: { n: 2, airDate: "2026-11-25" } }), "New S2");
  assert.equal(label({ type: "tv", releaseDate: "2019-01-01", latestSeason: { n: 2, airDate: "2025-11-25" } }), null);
  assert.equal(releaseBadge({ type: "movie", releaseDate: "2026-11-20" }, today)?.kind, "new");
  assert.equal(releaseBadge({ type: "movie", releaseDate: "2027-01-15" }, today)?.kind, "soon");
});

test("releaseNote writes the badge out with its date", () => {
  const today = "2026-12-02";
  const note = (s: Parameters<typeof releaseNote>[0]) => {
    const r = releaseNote(s, today);
    const date = s.latestSeason?.n! > 1 ? s.latestSeason?.airDate : (s.releaseDate ?? s.latestSeason?.airDate);
    return r && date ? r.replace(formatDate(date), "<date>") : r;
  };
  assert.equal(note({ type: "movie", releaseDate: "2026-11-20" }), "Released <date>");
  assert.equal(note({ type: "movie", releaseDate: "2027-01-15" }), "Releases <date>");
  assert.equal(note({ type: "movie", releaseDate: "2020-01-15" }), null);
  assert.equal(note({ type: "tv", releaseDate: "2026-11-20", latestSeason: { n: 1, airDate: "2026-11-20" } }), "Series premiered <date>");
  assert.equal(note({ type: "tv", latestSeason: { n: 1 } }), "Series coming soon");
  assert.equal(note({ type: "tv", releaseDate: "2019-01-01", latestSeason: { n: 3, airDate: "2027-02-01" } }), "Season 3 premieres <date>");
  assert.equal(note({ type: "tv", releaseDate: "2019-01-01", latestSeason: { n: 3 } }), "Season 3 coming soon");
  assert.equal(note({ type: "tv", releaseDate: "2019-01-01", latestSeason: { n: 2, airDate: "2026-11-25" } }), "Season 2 premiered <date>");
});

test("episodes from the next one to air on can't be watched yet, and finishing stops before them", () => {
  const today = "2026-12-22";
  const show = (season: number, episode: number, airDate = "2026-12-24") => ({ seasons, nextAir: { season, episode, airDate } });
  assert.equal(unaired({ season: 2, episode: 4 }, show(2, 5), today), undefined);
  assert.ok(unaired({ season: 2, episode: 5 }, show(2, 5), today));
  assert.ok(unaired({ season: 2, episode: 0 }, show(1, 9), today));
  assert.equal(unaired({ season: 2, episode: 5 }, show(2, 5, today), today), undefined); // out today
  assert.deepEqual(lastAired(show(2, 5), today), { season: 2, episode: 4 });
  assert.deepEqual(lastAired(show(2, 1), today), { season: 1, episode: 10 });
  assert.deepEqual(lastAired(show(3, 1), today), { season: 2, episode: 8 }); // not listed in seasons yet
  assert.deepEqual(lastAired(show(1, 1), today), { season: 1, episode: 0 });
});

test("only a failed viewer query counts as the backend being over its usage limit", () => {
  const failed = (fn: string) => new Error(`[CONVEX Q(${fn})] [Request ID: 5b18654a289cb24a] Server Error\n  Called by client`);
  assert.equal(isOverLimit(failed("users:viewer")), true);
  assert.equal(isOverLimit(failed("lists:mine")), false);
  assert.equal(isOverLimit(new TypeError("x is undefined")), false);
});

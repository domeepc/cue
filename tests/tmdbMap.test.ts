import assert from "node:assert/strict";
import { test } from "vitest";
import { discoverParams, genreId, genreLabel, interleave, mapDetails, mapItem, mapProviders, mapRegions, safeLink } from "../convex/tmdbMap.ts";

test("mapItem maps tv and movie, drops people and junk", () => {
  assert.deepEqual(
    mapItem({ media_type: "tv", id: 1, name: "Show", first_air_date: "2024-05-01", poster_path: "/p.jpg", vote_average: 8.66, vote_count: 10, overview: "o" }),
    { tmdbId: 1, type: "tv", title: "Show", year: "2024", posterPath: "/p.jpg", backdropPath: undefined, overview: "o", rating: 8.7, voteCount: 10, genres: [] },
  );
  assert.equal(mapItem({ id: 2, title: "Film" }, "movie")?.type, "movie");
  assert.equal(mapItem({ media_type: "person", id: 3, name: "X" }), null);
  assert.equal(mapItem({ media_type: "tv", id: "4", name: "X" }), null);
  assert.equal(mapItem({ media_type: "tv", id: 5, name: "X", poster_path: "javascript:alert(1)" })?.posterPath, undefined);
});

test("safeLink only allows https", () => {
  assert.equal(safeLink("https://www.themoviedb.org/tv/1/watch?locale=HR"), "https://www.themoviedb.org/tv/1/watch?locale=HR");
  assert.equal(safeLink("javascript:alert(1)"), undefined);
  assert.equal(safeLink("http://x.com"), undefined);
  assert.equal(safeLink(42), undefined);
});

test("mapProviders merges kinds per service", () => {
  const r = mapProviders({
    link: "https://x.org/watch",
    flatrate: [{ provider_id: 8, provider_name: "Netflix", logo_path: "/n.jpg" }],
    rent: [{ provider_id: 2, provider_name: "Apple TV", logo_path: "/a.jpg" }],
    buy: [{ provider_id: 2, provider_name: "Apple TV", logo_path: "/a.jpg" }],
  });
  assert.equal(r.link, "https://x.org/watch");
  assert.deepEqual(r.items.map((i) => [i.name, i.kinds]), [["Netflix", ["Stream"]], ["Apple TV", ["Rent", "Buy"]]]);
  assert.deepEqual(mapProviders(undefined), { link: undefined, items: [] });
});

test("mapDetails orders seasons and skips specials", () => {
  const d = mapDetails(
    { id: 1, name: "S", seasons: [{ season_number: 2, episode_count: 8 }, { season_number: 0, episode_count: 3 }, { season_number: 1, episode_count: 10 }] },
    "tv",
  );
  assert.deepEqual(d.seasons, [10, 8]);
  assert.equal(mapDetails({ id: 1, title: "F", runtime: 104 }, "movie").runtime, 104);
});

test("discoverParams builds TMDB discover params and ignores junk", () => {
  assert.equal(discoverParams("tv", {}, "2026-12-01"), null);
  assert.equal(discoverParams("tv", { genre: "horror", decade: 1995, minRating: 11, sort: "popular" }, "2026-12-01"), null);
  assert.deepEqual(discoverParams("movie", { genre: "action", decade: 1990, minRating: 7, sort: "rating" }, "2026-12-01"), {
    include_adult: "false",
    sort_by: "vote_average.desc",
    "vote_count.gte": "200",
    "primary_release_date.lte": "1999-12-31",
    "primary_release_date.gte": "1990-01-01",
    with_genres: "28",
    "vote_average.gte": "7",
  });
  assert.deepEqual(discoverParams("tv", { decade: 2020, sort: "newest" }, "2026-12-01"), {
    include_adult: "false",
    sort_by: "first_air_date.desc",
    "vote_count.gte": "10",
    "first_air_date.lte": "2026-12-01",
    "first_air_date.gte": "2020-01-01",
  });
});

test("genreId maps categories per type and rejects unknown slugs", () => {
  assert.equal(genreId("action", "tv"), 10759);
  assert.equal(genreId("horror", "tv"), undefined);
  assert.equal(genreId("constructor", "movie"), undefined);
  assert.equal(genreId(undefined, "movie"), undefined);
});

test("interleave alternates lists and keeps the tail", () => {
  assert.deepEqual(interleave<number | string>([[1, 2, 3], ["a"]]), [1, "a", 2, 3]);
  assert.deepEqual(interleave([]), []);
});

test("mapRegions keeps every country and drops bad keys", () => {
  const r = mapRegions({ HR: { flatrate: [{ provider_id: 8, provider_name: "Netflix" }] }, US: {}, __proto__x: {}, hr: {} });
  assert.deepEqual(Object.keys(r), ["HR", "US"]);
  assert.equal(r.HR.items[0].name, "Netflix");
  assert.deepEqual(mapRegions(null), {});
});

test("genres and episode length come through, labelled with our categories", () => {
  assert.deepEqual(mapItem({ media_type: "tv", id: 1, name: "S", genre_ids: [10759, 18, "x"] })?.genres, [10759, 18]);
  assert.deepEqual(mapDetails({ id: 1, title: "F", genres: [{ id: 28 }], runtime: 100 }, "movie").genres, [28]);
  assert.equal(mapDetails({ id: 1, name: "S", episode_run_time: [], last_episode_to_air: { runtime: 51 } }, "tv").runtime, 51);
  assert.equal(genreLabel(10759, "tv"), "Action");
  assert.equal(genreLabel(99999, "movie"), undefined);
});

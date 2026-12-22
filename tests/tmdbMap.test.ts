import assert from "node:assert/strict";
import { test } from "vitest";
import { discoverParams, genreId, genreLabel, interleave, mapDetails, mapItem, mapProviders, mapRegions, mapSeason, safeLink } from "../convex/tmdbMap.ts";

test("mapItem maps tv and movie, drops people and junk", () => {
  assert.deepEqual(
    mapItem({ media_type: "tv", id: 1, name: "Show", first_air_date: "2024-05-01", poster_path: "/p.jpg", vote_average: 8.66, vote_count: 10, overview: "o" }),
    { tmdbId: 1, type: "tv", title: "Show", year: "2024", releaseDate: "2024-05-01", posterPath: "/p.jpg", backdropPath: undefined, overview: "o", rating: 8.7, voteCount: 10, genres: [] },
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
  // An announced season with no episodes yet isn't one to watch.
  assert.deepEqual(mapDetails({ id: 1, name: "S", seasons: [{ season_number: 1, episode_count: 10 }, { season_number: 2, episode_count: 0 }] }, "tv").seasons, [10]);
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

test("credits: film directors, series creators and network", async () => {
  const { mapCredits } = await import("../convex/tmdbMap.ts");
  assert.deepEqual(
    mapCredits({ credits: { crew: [{ job: "Director", name: "Christopher Nolan" }, { job: "Writer", name: "X" }] }, production_companies: [{ name: "Warner Bros." }] }, "movie"),
    { makers: ["Christopher Nolan"], studio: "Warner Bros." },
  );
  assert.deepEqual(mapCredits({ created_by: [{ name: "Álex Pina" }], networks: [{ name: "Netflix" }], production_companies: [{ name: "Vancouver" }] }, "tv"), {
    makers: ["Álex Pina"],
    studio: "Netflix",
  });
  assert.deepEqual(mapCredits({}, "tv"), { makers: [] });
});

test("an episode group is used only when it splits the same episodes into more seasons", async () => {
  const { pickEpisodeGroup } = await import("../convex/tmdbMap.ts");
  const show = (groups: object[]) => ({ number_of_episodes: 41, number_of_seasons: 3, episode_groups: { results: groups } });
  assert.equal(pickEpisodeGroup(show([{ id: "parts", type: 4, episode_count: 41, group_count: 5 }])), "parts");
  assert.equal(pickEpisodeGroup(show([{ id: "edited", type: 4, episode_count: 48, group_count: 5 }])), undefined); // other episodes
  assert.equal(pickEpisodeGroup(show([{ id: "arcs", type: 5, episode_count: 41, group_count: 9 }])), undefined); // story arcs aren't seasons
  assert.equal(pickEpisodeGroup(show([{ id: "same", type: 1, episode_count: 41, group_count: 3 }])), undefined);
  assert.equal(pickEpisodeGroup(show([{ id: "a", type: 4, episode_count: 41, group_count: 7 }, { id: "b", type: 1, episode_count: 41, group_count: 5 }])), "b");
});

test("group seasons are ordered, renumbered from 1, and skip specials", async () => {
  const { mapGroupSeasons } = await import("../convex/tmdbMap.ts");
  const ep = (season_number: number, order: number, name: string) => ({ season_number, order, name, episode_number: 9 });
  const seasons = mapGroupSeasons({
    groups: [
      { order: 2, episodes: [ep(2, 1, "d"), ep(2, 0, "c")] },
      { order: 1, episodes: [ep(1, 0, "a"), ep(0, 1, "special"), ep(1, 2, "b")] },
      { order: 3, episodes: [ep(0, 0, "only special")] },
    ],
  });
  assert.deepEqual(seasons.map((s) => s.map((e) => `${e.n}${e.name}`)), [["1a", "2b"], ["1c", "2d"]]);
});

test("remapPlace keeps the same episode across different season splits", async () => {
  const { remapPlace } = await import("../convex/tmdbMap.ts");
  assert.deepEqual(remapPlace({ season: 2, episode: 3 }, [15, 16, 10], [9, 6, 8, 8, 10]), { season: 3, episode: 3 }); // episode 18
  assert.deepEqual(remapPlace({ season: 1, episode: 0 }, [15, 16, 10], [9, 6]), { season: 1, episode: 0 });
  assert.deepEqual(remapPlace({ season: 3, episode: 10 }, [15, 16, 10], [9, 6, 8, 8, 10]), { season: 5, episode: 10 });
  assert.deepEqual(remapPlace({ season: 9, episode: 9 }, [1], [2, 2]), { season: 2, episode: 2 }); // past the end: clamp
});

test("mapSeason keeps an episode's rating only once it has 5 votes", () => {
  const eps = mapSeason({ episodes: [
    { episode_number: 1, name: "A", vote_average: 8.46, vote_count: 12 },
    { episode_number: 2, name: "B", vote_average: 9, vote_count: 2 },
  ] });
  assert.deepEqual(eps.map((e) => e.rating), [8.5, undefined]);
});

test("mapLatestSeason finds the newest season and its premiere", async () => {
  const { mapLatestSeason } = await import("../convex/tmdbMap.ts");
  const seasons = [{ season_number: 0, air_date: "2020-01-01" }, { season_number: 1, air_date: "2021-03-01" }, { season_number: 2, air_date: "2027-01-10" }];
  assert.deepEqual(mapLatestSeason({ seasons }), { n: 2, airDate: "2027-01-10" });
  // Announced, no date on the season: the next episode's date fills in when it opens that season.
  const undated = [{ season_number: 1, air_date: "2021-03-01" }, { season_number: 2, air_date: null }];
  assert.deepEqual(mapLatestSeason({ seasons: undated }), { n: 2 });
  assert.deepEqual(mapLatestSeason({ seasons: undated, next_episode_to_air: { season_number: 2, episode_number: 1, air_date: "2027-02-02" } }), { n: 2, airDate: "2027-02-02" });
  assert.equal(mapLatestSeason({ seasons: undated, status: "Ended" }), undefined);
  assert.equal(mapLatestSeason({ seasons: [] }), undefined);
});

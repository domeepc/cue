import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { api, components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { action, internalAction, internalMutation, internalQuery, query, type ActionCtx, type MutationCtx } from "./_generated/server";
import { nextEpisode, unaired } from "../src/lib/format";
import { lean, PER_LIST, regionOf, writeRegions } from "./lib";
import { castMember, episode, latestSeason, nextAir, providerSet, showType } from "./schema";
import {
  discoverParams,
  genreId,
  groupNextAir,
  interleave,
  mapCast,
  mapCredits,
  mapDetails,
  mapGroupSeasons,
  mapItem,
  mapLatestSeason,
  mapSeason,
  mapSimilar,
  pickEpisodeGroup,
  remapPlace,
  type Episode,
  type ShowFields,
  type ShowType,
} from "./tmdbMap";

const BROWSE_TTL = 60 * 60 * 1000; // 1 h
const rateLimiter = new RateLimiter(components.rateLimiter, {
  // One shared budget for every TMDB request, kept under TMDB's ~50 requests/s. Cached results never spend it.
  tmdb: { kind: "token bucket", rate: 1800, period: MINUTE, capacity: 120 },
  // Each account's share of it, so one person can't use it all up. Signed-out visitors can't be told apart and share one.
  // shortcut: a script can make many guest accounts; add bot protection to guest sign-in if that happens.
  tmdbPerUser: { kind: "token bucket", rate: 300, period: MINUTE, capacity: 60 },
  tmdbSignedOut: { kind: "token bucket", rate: 900, period: MINUTE, capacity: 60 },
});
const DETAILS_TTL = 24 * 60 * 60 * 1000; // plan: refresh providers after 24 h

const mode = v.union(v.literal("trending"), v.literal("series"), v.literal("films"));
const BROWSE_PATH = { trending: "/trending/all/week", series: "/trending/tv/week", films: "/trending/movie/week" };
const MODE_TYPE = { trending: undefined, series: "tv", films: "movie" } as const;
const filters = v.object({
  genre: v.optional(v.string()), // category slug from GENRES
  decade: v.optional(v.number()),
  minRating: v.optional(v.number()),
  sort: v.optional(v.union(v.literal("popular"), v.literal("rating"), v.literal("newest"))),
});

const showFields = v.object({
  tmdbId: v.number(),
  type: showType,
  title: v.string(),
  year: v.optional(v.string()),
  releaseDate: v.optional(v.string()),
  posterPath: v.optional(v.string()),
  backdropPath: v.optional(v.string()),
  overview: v.string(),
  rating: v.number(),
  voteCount: v.number(),
  genres: v.optional(v.array(v.number())),
});
// A series' newest season as just fetched; latestSeason is left out when it has none.
const seasonCheck = v.object({ tmdbId: v.number(), latestSeason: v.optional(latestSeason) });

/** Whose share of the TMDB budget a request spends: an account's, the signed-out visitors', or none for our daily job. */
type Caller = Id<"users"> | "signedOut" | "daily";
const callerOf = async (ctx: ActionCtx): Promise<Caller> => (await getAuthUserId(ctx)) ?? "signedOut";
/** Cached details older than this are fetched again. Signed-out visits rarely do: crawlers opening every show used up the Convex quota. */
const staleBefore = (caller: Caller) => Date.now() - (caller === "signedOut" ? 30 * DETAILS_TTL : DETAILS_TTL);

/** The API key never leaves the server: it lives in Convex env vars and only actions read it. */
async function tmdb(ctx: ActionCtx, caller: Caller, path: string, params: Record<string, string> = {}) {
  const share =
    caller === "daily"
      ? { ok: true }
      : caller === "signedOut"
        ? await rateLimiter.limit(ctx, "tmdbSignedOut")
        : await rateLimiter.limit(ctx, "tmdbPerUser", { key: caller });
  if (!share.ok || !(await rateLimiter.limit(ctx, "tmdb")).ok) throw new ConvexError("Show data is busy right now. Try again in a moment.");
  const token = process.env.TMDB_READ_TOKEN;
  if (!token) throw new ConvexError("Show data is unavailable right now. Try again in a moment.");
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.searchParams.set("language", "en-US");
  for (const [k, val] of Object.entries(params)) url.searchParams.set(k, val);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new ConvexError("Show data is unavailable right now. Try again in a moment.");
  return res.json();
}

/** Discover grid: trending, filtered browsing (one type, or series and films mixed), or a title search. Cached for an hour. */
export const browse = action({
  args: { mode, query: v.optional(v.string()), filters: v.optional(filters) },
  handler: async (ctx, args): Promise<Doc<"shows">[]> => {
    const q = (args.query ?? "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, 100);
    const searching = q.length >= 2;
    const want = MODE_TYPE[args.mode];
    const f = args.filters ?? {};
    // Trending + a genre mixes series and films, skipping a type that has no such genre (e.g. Horror series).
    const types: ShowType[] = want ? [want] : (["tv", "movie"] as const).filter((t) => !f.genre || genreId(f.genre, t));
    const today = new Date().toISOString().slice(0, 10);
    // Search ignores filters; with no filter set, browsing stays on trending.
    const discover = searching
      ? []
      : types.flatMap((t) => {
          const p = discoverParams(t, f, today);
          return p ? [{ type: t, params: p }] : [];
        });
    const key = searching
      ? `search:${args.mode}:${q}`
      : discover.length
        ? `discover:${discover.map((d) => `${d.type}?${new URLSearchParams(d.params)}`).join("|")}`
        : `browse:${args.mode}`;
    const cached = await ctx.runQuery(internal.tmdb.cached, { key, since: Date.now() - BROWSE_TTL });
    if (cached) return cached;
    const caller = await callerOf(ctx);

    const results = (json: any, type?: ShowType) =>
      (Array.isArray(json?.results) ? json.results : [])
        .map((r: unknown) => mapItem(r, type))
        .filter((s: ShowFields | null): s is ShowFields => s !== null && (!want || s.type === want));
    // shortcut: mixed lists alternate series and films instead of a true merged ranking; fine for 20 items.
    const items: ShowFields[] = (
      searching
        ? results(await tmdb(ctx, caller, "/search/multi", { query: q, include_adult: "false" }))
        : discover.length
          ? interleave(await Promise.all(discover.map(async (d) => results(await tmdb(ctx, caller, `/discover/${d.type}`, d.params), d.type))))
          : results(await tmdb(ctx, caller, BROWSE_PATH[args.mode]), want)
    ).slice(0, 20);
    // Lists don't say when a series' newest season airs: look it up for series not checked in the last day.
    // A failed lookup only costs the badge, never the grid.
    // Trending only, which everyone shares: every search and filter is a new request, and would wait on up to 20 lookups.
    const tvIds = searching || discover.length ? [] : items.filter((i) => i.type === "tv").map((i) => i.tmdbId);
    const fresh = new Set(await ctx.runQuery(internal.tmdb.checkedSeasons, { tmdbIds: tvIds, since: Date.now() - DETAILS_TTL }));
    const checks = (
      await Promise.all(
        tvIds
          .filter((id) => !fresh.has(id))
          .map((tmdbId) =>
            tmdb(ctx, caller, `/tv/${tmdbId}`).then(
              (raw) => ({ tmdbId, latestSeason: mapLatestSeason(raw) }),
              () => null,
            ),
          ),
      )
    ).filter((c) => c !== null);
    return await ctx.runMutation(internal.tmdb.store, { key, items, checks });
  },
});

/** Daily cleanup: cache rows past their hour are never served again. */
export const pruneBrowseCache = internalMutation({
  args: {},
  handler: async (ctx) => {
    const old = await ctx.db.query("browseCache").withIndex("by_fetchedAt", (q) => q.lt("fetchedAt", Date.now() - BROWSE_TTL)).take(500);
    for (const row of old) await ctx.db.delete(row._id);
    if (old.length === 500) await ctx.scheduler.runAfter(0, internal.tmdb.pruneBrowseCache, {});
  },
});

export const cached = internalQuery({
  args: { key: v.string(), since: v.number() },
  handler: async (ctx, { key, since }) => {
    const hit = await ctx.db.query("browseCache").withIndex("by_key", (q) => q.eq("key", key)).unique();
    if (!hit || hit.fetchedAt < since) return null;
    const docs = await Promise.all(hit.showIds.map((id) => ctx.db.get(id)));
    return docs.filter((d) => d !== null).map(lean);
  },
});

/** TMDB ids of series whose newest season was checked since `since`. */
export const checkedSeasons = internalQuery({
  args: { tmdbIds: v.array(v.number()), since: v.number() },
  handler: async (ctx, { tmdbIds, since }) => {
    const docs = await Promise.all(
      tmdbIds.map((tmdbId) => ctx.db.query("shows").withIndex("by_tmdbId", (q) => q.eq("type", "tv").eq("tmdbId", tmdbId)).unique()),
    );
    return tmdbIds.filter((_, i) => (docs[i]?.latestSeasonAt ?? 0) > since);
  },
});

/** Adds a title to the shows cache, or updates it with what TMDB just returned. */
async function upsertShow(ctx: MutationCtx, item: ShowFields & Partial<Pick<Doc<"shows">, "latestSeason" | "latestSeasonAt">>): Promise<Doc<"shows">> {
  const existing = await ctx.db
    .query("shows")
    .withIndex("by_tmdbId", (q) => q.eq("type", item.type).eq("tmdbId", item.tmdbId))
    .unique();
  if (!existing) return (await ctx.db.get(await ctx.db.insert("shows", item)))!;
  // Skip no-op patches: each write invalidates every live query that read the show.
  const changed = (Object.keys(item) as (keyof typeof item)[]).some((k) => JSON.stringify(item[k]) !== JSON.stringify(existing[k]));
  if (changed) await ctx.db.patch(existing._id, item);
  return { ...existing, ...item };
}

export const store = internalMutation({
  args: { key: v.string(), items: v.array(showFields), checks: v.optional(v.array(seasonCheck)) },
  handler: async (ctx, { key, items, checks = [] }) => {
    const now = Date.now();
    const docs: Doc<"shows">[] = [];
    for (const show of items) {
      const check = show.type === "tv" ? checks.find((c) => c.tmdbId === show.tmdbId) : undefined;
      // An explicit undefined clears a season that's gone, e.g. an announcement TMDB took back.
      docs.push(await upsertShow(ctx, check ? { ...show, latestSeason: check.latestSeason, latestSeasonAt: now } : show));
    }
    const showIds = docs.map((d) => d._id);
    const hit = await ctx.db.query("browseCache").withIndex("by_key", (q) => q.eq("key", key)).unique();
    if (hit) await ctx.db.patch(hit._id, { showIds, fetchedAt: now });
    else await ctx.db.insert("browseCache", { key, showIds, fetchedAt: now });
    return docs.map(lean);
  },
});

/** Reactive show data for the show page. Takes the raw URL segment, so a bad link returns null instead of throwing. */
export const show = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const showId = ctx.db.normalizeId("shows", id);
    return showId ? await ctx.db.get(showId) : null;
  },
});

/** One country's services for the show page: null until they're fetched. */
export const providers = query({
  args: { id: v.id("shows"), region: v.string() },
  handler: async (ctx, { id, region }) => (await regionOf(ctx, id, region)) ?? null,
});

/** The show page's actors and "You may like" titles: null until the details are fetched. */
export const extras = query({
  args: { id: v.id("shows") },
  handler: async (ctx, { id }) => {
    const row = await ctx.db.query("extras").withIndex("by_show", (q) => q.eq("showId", id)).unique();
    if (!row) return null;
    const similar = await Promise.all(row.similar.map((s) => ctx.db.get(s)));
    return { cast: row.cast, similar: similar.filter((s) => s !== null).map(lean) };
  },
});

export const storeExtras = internalMutation({
  args: { id: v.id("shows"), cast: v.array(castMember), similar: v.array(showFields) },
  handler: async (ctx, { id, cast, similar }) => {
    const ids: Id<"shows">[] = [];
    for (const s of similar) ids.push((await upsertShow(ctx, s))._id);
    const hit = await ctx.db.query("extras").withIndex("by_show", (q) => q.eq("showId", id)).unique();
    if (hit) await ctx.db.patch(hit._id, { cast, similar: ids });
    else await ctx.db.insert("extras", { showId: id, cast, similar: ids });
  },
});

/** Fetches seasons, credits, actors, similar titles and `region`'s providers when missing or older than 24 h (30 days for signed-out visitors). */
export const refresh = action({
  args: { id: v.id("shows"), region: v.optional(v.string()) },
  handler: async (ctx, { id, region }) => refreshShow(ctx, await callerOf(ctx), id, region),
});

/** Fetches a series' seasons right after it's added to a list, so its row there has episode buttons. */
export const refreshAdded = internalAction({
  args: { id: v.id("shows"), userId: v.id("users"), region: v.optional(v.string()) },
  handler: async (ctx, { id, userId, region }) => refreshShow(ctx, userId, id, region),
});

/** refresh's work, shared with refreshAdded and the daily notification check. Without `region` only the saved countries are updated. */
export async function refreshShow(ctx: ActionCtx, caller: Caller, id: Id<"shows">, region?: string) {
  if (region && !/^[A-Z]{2}$/.test(region)) throw new ConvexError("Unknown country.");
  const show = await ctx.runQuery(internal.tmdb.getShow, { id });
  if (!show) return;
  const fresh = show.credits && show.providersFetchedAt && show.providersFetchedAt > staleBefore(caller);
  const hasRegion = !region || (await ctx.runQuery(api.tmdb.providers, { id, region }));
  if (fresh && hasRegion && (await ctx.runQuery(api.tmdb.extras, { id }))) return;
  const extra = show.type === "movie" ? "credits,recommendations" : "episode_groups,aggregate_credits,recommendations";
  const raw = await tmdb(ctx, caller, `/${show.type}/${show.tmdbId}`, { append_to_response: `watch/providers,${extra}` });
  const d = mapDetails(raw, show.type);
  let { seasons, nextAir } = d;
  let bySeason: Episode[][] = [];
  const episodeGroup = show.type === "tv" ? pickEpisodeGroup(raw) : undefined;
  if (episodeGroup) {
    bySeason = mapGroupSeasons(await tmdb(ctx, caller, `/tv/episode_group/${episodeGroup}`));
    seasons = bySeason.map((s) => s.length);
    nextAir = groupNextAir(bySeason, new Date().toISOString().slice(0, 10));
  }
  await ctx.runMutation(internal.tmdb.storeDetails, {
    id,
    overview: d.overview ?? show.overview,
    rating: d.rating ?? show.rating,
    voteCount: d.voteCount ?? show.voteCount,
    posterPath: d.posterPath ?? show.posterPath,
    backdropPath: d.backdropPath ?? show.backdropPath,
    seasons,
    episodeGroup,
    nextAir,
    runtime: d.runtime,
    genres: d.genres,
    releaseDate: d.releaseDate,
    latestSeason: d.latestSeason,
    credits: mapCredits(raw, show.type),
    regions: d.regions,
    region,
  });
  // The group call had every season's episodes: keep them, so the episode list needs no more requests today.
  if (episodeGroup) {
    await ctx.runMutation(internal.tmdb.storeSeasons, { id, episodeGroup, seasons: bySeason.map((episodes, i) => ({ season: i + 1, episodes })) });
  }
  await ctx.runMutation(internal.tmdb.storeExtras, { id, cast: mapCast(raw, show.type), similar: mapSimilar(raw, show.type) });
}

/** A season's episodes for the show page, once loadSeason has cached them. */
export const season = query({
  args: { id: v.id("shows"), season: v.number() },
  handler: async (ctx, { id, season }) => {
    const hit = await ctx.db.query("seasonCache").withIndex("by_show_season", (q) => q.eq("showId", id).eq("season", season)).unique();
    return hit ? { episodes: hit.episodes, fetchedAt: hit.fetchedAt } : null;
  },
});

/** Fetches a season's episodes from TMDB unless they were fetched in the last 24 h (30 days for signed-out visitors). */
export const loadSeason = action({
  args: { id: v.id("shows"), season: v.number() },
  handler: async (ctx, { id, season }) => loadSeasonEpisodes(ctx, await callerOf(ctx), id, season),
});

/** loadSeason's work, shared with the daily notification check. */
export async function loadSeasonEpisodes(ctx: ActionCtx, caller: Caller, id: Id<"shows">, season: number) {
  const show = await ctx.runQuery(internal.tmdb.getShow, { id });
  if (!show || show.type !== "tv" || !Number.isInteger(season) || season < 1 || season > (show.seasons?.length ?? 0)) return;
  const hit = await ctx.runQuery(api.tmdb.season, { id, season });
  if (hit && hit.fetchedAt > staleBefore(caller)) return;
  if (show.episodeGroup) {
    const bySeason = mapGroupSeasons(await tmdb(ctx, caller, `/tv/episode_group/${show.episodeGroup}`));
    await ctx.runMutation(internal.tmdb.storeSeasons, { id, episodeGroup: show.episodeGroup, seasons: bySeason.map((episodes, i) => ({ season: i + 1, episodes })) });
  } else {
    const episodes: Episode[] = mapSeason(await tmdb(ctx, caller, `/tv/${show.tmdbId}/season/${season}`));
    await ctx.runMutation(internal.tmdb.storeSeasons, { id, seasons: [{ season, episodes }] });
  }
}

export const storeSeasons = internalMutation({
  args: { id: v.id("shows"), episodeGroup: v.optional(v.string()), seasons: v.array(v.object({ season: v.number(), episodes: v.array(episode) })) },
  handler: async (ctx, { id, episodeGroup, seasons }) => {
    // Fetched under another numbering, while a refresh switched it: these would be the wrong episodes.
    if ((await ctx.db.get(id))?.episodeGroup !== episodeGroup) return;
    const fetchedAt = Date.now();
    for (const { season, episodes } of seasons) {
      const hit = await ctx.db.query("seasonCache").withIndex("by_show_season", (q) => q.eq("showId", id).eq("season", season)).unique();
      if (hit) await ctx.db.patch(hit._id, { episodes, fetchedAt });
      else await ctx.db.insert("seasonCache", { showId: id, season, episodes, fetchedAt });
    }
  },
});

export const getShow = internalQuery({
  args: { id: v.id("shows") },
  handler: (ctx, { id }) => ctx.db.get(id),
});

export const storeDetails = internalMutation({
  args: {
    id: v.id("shows"),
    overview: v.string(),
    rating: v.number(),
    voteCount: v.number(),
    posterPath: v.optional(v.string()),
    backdropPath: v.optional(v.string()),
    seasons: v.optional(v.array(v.number())),
    episodeGroup: v.optional(v.string()),
    runtime: v.optional(v.number()),
    genres: v.optional(v.array(v.number())),
    releaseDate: v.optional(v.string()),
    latestSeason: v.optional(latestSeason),
    nextAir: v.optional(nextAir),
    credits: v.object({ makers: v.array(v.string()), studio: v.optional(v.string()) }),
    regions: v.record(v.string(), providerSet),
    region: v.optional(v.string()),
  },
  handler: async (ctx, { id, regions, region, ...fields }) => {
    const show = await ctx.db.get(id);
    if (!show) return;
    const now = Date.now();
    // Seasons renumbered (an episode group switched on or off): keep everyone on the same episode.
    const from = show.seasons;
    const to = fields.seasons;
    const renumbered = !!from?.length && !!to?.length && show.episodeGroup !== fields.episodeGroup;
    const airDate = fields.latestSeason?.airDate;
    const today = new Date(now).toISOString().slice(0, 10);
    const aired = !!airDate && airDate <= today;
    if (to?.length && (renumbered || aired)) {
      // shortcut: reads every entry of the show in one mutation; batch with the scheduler if a show passes a few thousand entries.
      for (const e of await ctx.db.query("entries").withIndex("by_show", (q) => q.eq("showId", id)).collect()) {
        const place = renumbered ? remapPlace(e, from!, to) : { season: e.season, episode: e.episode };
        // Finished, then more episodes came out: back to watching, at the first new one. S1 E0 means it was finished
        // before its seasons were known, so there's no place to go back to.
        const next = nextEpisode(place, to);
        const reopen = aired && e.status === "finished" && (place.season > 1 || place.episode > 0) && next && !unaired(next, fields, today);
        if (renumbered || reopen) await ctx.db.patch(e._id, { ...place, ...(reopen ? { status: "watching" as const } : {}) });
      }
    }
    if (renumbered) {
      for (const c of await ctx.db.query("seasonCache").withIndex("by_show_season", (q) => q.eq("showId", id)).take(PER_LIST)) {
        await ctx.db.delete(c._id); // cached under the old numbering
      }
    }
    await writeRegions(ctx, id, regions, region);
    await ctx.db.patch(id, {
      ...fields,
      // Series: always written, so what TMDB dropped is cleared too. (Convex leaves undefined arguments out of `fields`.)
      ...(show.type === "tv" ? { latestSeason: fields.latestSeason, latestSeasonAt: now, episodeGroup: fields.episodeGroup, nextAir: fields.nextAir } : {}),
      regions: undefined, // clears legacy data
      providers: undefined,
      detailsFetchedAt: now,
      providersFetchedAt: now,
    });
  },
});

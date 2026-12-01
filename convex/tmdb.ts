import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { action, internalMutation, internalQuery, query } from "./_generated/server";
import { showType } from "./schema";
import { discoverParams, mapDetails, mapItem, type ShowFields } from "./tmdbMap";

const BROWSE_TTL = 60 * 60 * 1000; // 1 h
const DETAILS_TTL = 24 * 60 * 60 * 1000; // plan: refresh providers after 24 h

const mode = v.union(v.literal("trending"), v.literal("series"), v.literal("films"));
const BROWSE_PATH = { trending: "/trending/all/week", series: "/trending/tv/week", films: "/trending/movie/week" };
const MODE_TYPE = { trending: undefined, series: "tv", films: "movie" } as const;
const filters = v.object({
  genre: v.optional(v.number()),
  decade: v.optional(v.number()),
  minRating: v.optional(v.number()),
  sort: v.optional(v.union(v.literal("popular"), v.literal("rating"), v.literal("newest"))),
});

const showFields = v.object({
  tmdbId: v.number(),
  type: showType,
  title: v.string(),
  year: v.optional(v.string()),
  posterPath: v.optional(v.string()),
  backdropPath: v.optional(v.string()),
  overview: v.string(),
  rating: v.number(),
  voteCount: v.number(),
});

/** The API key never leaves the server: it lives in Convex env vars and only actions read it. */
async function tmdb(path: string, params: Record<string, string> = {}) {
  const token = process.env.TMDB_READ_TOKEN;
  if (!token) throw new ConvexError("Show data is not configured yet.");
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

/** Discover grid: trending by type, filtered by type, or a title search. Results are cached for an hour. */
export const browse = action({
  args: { mode, query: v.optional(v.string()), filters: v.optional(filters) },
  handler: async (ctx, args): Promise<Doc<"shows">[]> => {
    const q = (args.query ?? "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, 100);
    const searching = q.length >= 2;
    const want = MODE_TYPE[args.mode];
    // Filters apply to series and films only; search ignores them.
    const discover = !searching && want ? discoverParams(want, args.filters ?? {}, new Date().toISOString().slice(0, 10)) : null;
    const key = searching
      ? `search:${args.mode}:${q}`
      : discover
        ? `discover:${want}:${new URLSearchParams(discover)}`
        : `browse:${args.mode}`;
    const cached = await ctx.runQuery(internal.tmdb.cached, { key, since: Date.now() - BROWSE_TTL });
    if (cached) return cached;

    const json = searching
      ? await tmdb("/search/multi", { query: q, include_adult: "false" })
      : discover
        ? await tmdb(`/discover/${want}`, discover)
        : await tmdb(BROWSE_PATH[args.mode]);
    const items = (Array.isArray(json?.results) ? json.results : [])
      .map((r: unknown) => mapItem(r, searching ? undefined : want))
      .filter((s: ShowFields | null): s is ShowFields => s !== null && (!want || s.type === want))
      .slice(0, 20);
    return await ctx.runMutation(internal.tmdb.store, { key, items });
  },
});

export const cached = internalQuery({
  args: { key: v.string(), since: v.number() },
  handler: async (ctx, { key, since }) => {
    const hit = await ctx.db.query("browseCache").withIndex("by_key", (q) => q.eq("key", key)).unique();
    if (!hit || hit.fetchedAt < since) return null;
    const docs = await Promise.all(hit.showIds.map((id) => ctx.db.get(id)));
    return docs.filter((d) => d !== null);
  },
});

export const store = internalMutation({
  args: { key: v.string(), items: v.array(showFields) },
  handler: async (ctx, { key, items }) => {
    const docs: Doc<"shows">[] = [];
    for (const item of items) {
      const existing = await ctx.db
        .query("shows")
        .withIndex("by_tmdbId", (q) => q.eq("type", item.type).eq("tmdbId", item.tmdbId))
        .unique();
      if (existing) {
        await ctx.db.patch(existing._id, item);
        docs.push({ ...existing, ...item });
      } else {
        const id = await ctx.db.insert("shows", item);
        docs.push((await ctx.db.get(id))!);
      }
    }
    const showIds = docs.map((d) => d._id);
    const hit = await ctx.db.query("browseCache").withIndex("by_key", (q) => q.eq("key", key)).unique();
    if (hit) await ctx.db.patch(hit._id, { showIds, fetchedAt: Date.now() });
    else await ctx.db.insert("browseCache", { key, showIds, fetchedAt: Date.now() });
    return docs;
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

/** Fetches seasons and Croatian providers when missing or older than 24 h. */
export const refresh = action({
  args: { id: v.id("shows") },
  handler: async (ctx, { id }) => {
    const show = await ctx.runQuery(internal.tmdb.getShow, { id });
    if (!show) return;
    if (show.providersFetchedAt && show.providersFetchedAt > Date.now() - DETAILS_TTL) return;
    const raw = await tmdb(`/${show.type}/${show.tmdbId}`, { append_to_response: "watch/providers" });
    const d = mapDetails(raw, show.type);
    await ctx.runMutation(internal.tmdb.storeDetails, {
      id,
      overview: d.overview ?? show.overview,
      seasons: d.seasons,
      runtime: d.runtime,
      providers: d.providers,
    });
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
    seasons: v.optional(v.array(v.number())),
    runtime: v.optional(v.number()),
    providers: v.object({
      link: v.optional(v.string()),
      items: v.array(v.object({ id: v.number(), name: v.string(), logoPath: v.optional(v.string()), kinds: v.array(v.string()) })),
    }),
  },
  handler: async (ctx, { id, ...fields }) => {
    const now = Date.now();
    await ctx.db.patch(id, { ...fields, detailsFetchedAt: now, providersFetchedAt: now });
  },
});

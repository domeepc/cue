import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { inBatches, isToken, makeToken, PER_LIST, regionOf, requireUser } from "./lib";
import { allOwnEntries, bestByShow } from "./listHelpers";
import { episodesWatched, genreLabel } from "./tmdbMap";

// Used when TMDB has no length: a typical drama episode, a typical feature film.
const EPISODE_MINUTES = 42;
const FILM_MINUTES = 110;
// Under this many TMDB votes, a title counts as a deep cut.
const DEEP_CUT_VOTES = 500;

// Taste buddy limits: the viewer's favourites that are compared, entries read per show, and the overlap that counts.
// shortcut: only each show's 50 oldest entries are looked at; precompute matches in a cron once shows have more fans.
const BUDDY_PICKS = 20;
const BUDDY_FANS = 50;
const BUDDY_MIN_COMMON = 3;

const isSeen = (e: Doc<"entries">) => e.status === "finished" || e.status === "watching";

const top = <T,>(counts: Map<string, T & { count: number }>, n: number) => [...counts.values()].sort((a, b) => b.count - a.count).slice(0, n);

/** The signed-in user, or null when signed out or in an anonymous session: Wrapped is for real accounts only. */
async function realUser(ctx: QueryCtx) {
  const userId = await getAuthUserId(ctx);
  const user = userId ? await ctx.db.get(userId) : null;
  return user && !user.isAnonymous ? user : null;
}

/**
 * The viewer's "Wrapped": everything they've tracked, summed up. A show on several lists counts once,
 * at its furthest progress. Null when signed out.
 */
export const wrapped = query({
  args: { region: v.optional(v.string()) },
  handler: async (ctx, { region }) => {
    const user = await realUser(ctx);
    return user ? await computeWrapped(ctx, user._id, region) : null;
  },
});

/**
 * How close the viewer's nearest match on Cue is: the share of the viewer's favourites that person has also watched,
 * less where their ratings differ. Says nothing about who it is: no name, id, or titles, only a rounded
 * percentage and the genres of the shows in common. Null when nobody shares enough.
 */
export const tasteBuddy = query({
  args: {},
  handler: async (ctx) => {
    const user = await realUser(ctx);
    if (!user) return null;
    const picks = [...bestByShow(await allOwnEntries(ctx, user._id)).values()]
      .filter(isSeen)
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.updatedAt - a.updatedAt)
      .slice(0, BUDDY_PICKS);
    if (picks.length < BUDDY_MIN_COMMON) return null;

    const fans = await Promise.all(
      picks.map((p) => ctx.db.query("entries").withIndex("by_show", (q) => q.eq("showId", p.showId)).take(BUDDY_FANS)),
    );
    const listIds = [...new Set(fans.flat().filter(isSeen).map((e) => e.listId))];
    const owners = new Map(await inBatches(listIds, 500, async (id) => [id, (await ctx.db.get(id))?.ownerId] as const));

    const people = new Map<Id<"users">, { score: number; common: Id<"shows">[] }>();
    picks.forEach((pick, i) => {
      // Someone with the show on several lists counts once, at their closest rating.
      const closeness = new Map<Id<"users">, number>();
      for (const e of fans[i].filter(isSeen)) {
        const owner = owners.get(e.listId);
        if (!owner || owner === user._id) continue;
        const c = pick.rating && e.rating ? 1 - Math.abs(pick.rating - e.rating) / 10 : 1;
        closeness.set(owner, Math.max(c, closeness.get(owner) ?? 0));
      }
      for (const [owner, c] of closeness) {
        const p = people.get(owner) ?? { score: 0, common: [] };
        people.set(owner, { score: p.score + c, common: [...p.common, pick.showId] });
      }
    });

    const ranked = [...people].filter(([, p]) => p.common.length >= BUDDY_MIN_COMMON).sort(([, a], [, b]) => b.score - a.score);
    for (const [id, { score, common }] of ranked) {
      const person = await ctx.db.get(id);
      if (!person || person.isAnonymous) continue; // guests aren't matched
      const genres = new Map<string, { label: string; count: number }>();
      for (const show of await Promise.all(common.map((s) => ctx.db.get(s)))) {
        if (show) countGenres(genres, show);
      }
      return { match: Math.round((score / picks.length) * 20) * 5, genres: top(genres, 2).map((g) => g.label) };
    }
    return null;
  },
});

/**
 * Someone's Wrapped, opened from the link they shared. Returns only their first name and the stats
 * (no ids, email or lists); null when the link is wrong or was turned off.
 */
export const shared = query({
  args: { token: v.string(), region: v.optional(v.string()) },
  handler: async (ctx, { token, region }) => {
    if (!isToken(token)) return null;
    const link = await ctx.db.query("wrappedLinks").withIndex("by_token", (q) => q.eq("token", token)).unique();
    if (!link) return null;
    const owner = await ctx.db.get(link.userId);
    if (!owner) return null;
    const name = (typeof owner.name === "string" && owner.name.trim().split(/\s+/)[0]) || "A Cue viewer";
    return { name, stats: await computeWrapped(ctx, link.userId, region) };
  },
});

/** The viewer's own Wrapped link token, if they've shared one. */
export const myLink = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    return (await ctx.db.query("wrappedLinks").withIndex("by_user", (q) => q.eq("userId", userId)).unique())?.token ?? null;
  },
});

/** Creates the viewer's Wrapped link, or returns the one they already have. Real accounts only. */
export const share = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUser(ctx);
    if ((await ctx.db.get(userId))?.isAnonymous) throw new ConvexError("Create a free account to share your Wrapped.");
    const existing = await ctx.db.query("wrappedLinks").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
    if (existing) return existing.token;
    const token = makeToken();
    await ctx.db.insert("wrappedLinks", { userId, token });
    return token;
  },
});

/** Turns the viewer's Wrapped link off: the old link stops working, and sharing again makes a new one. */
export const unshare = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUser(ctx);
    const existing = await ctx.db.query("wrappedLinks").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
    if (existing) await ctx.db.delete(existing._id);
    return null;
  },
});

function countGenres(genres: Map<string, { label: string; count: number }>, show: Doc<"shows">) {
  for (const label of new Set((show.genres ?? []).map((g) => genreLabel(g, show.type)).filter(Boolean) as string[])) {
    genres.set(label, { label, count: (genres.get(label)?.count ?? 0) + 1 });
  }
}

type Card = { title: string; posterPath?: string };
type Maker = { name: string; count: number; shows: Card[] };

/** The name behind the most watched titles, with up to three of them. One title isn't a favourite, so it takes two. */
function favourite(makers: Map<string, Maker>) {
  const [m] = top(makers, 1);
  return m && m.count >= 2 ? { ...m, shows: m.shows.slice(0, 3) } : null;
}

async function computeWrapped(ctx: QueryCtx, userId: Id<"users">, region: string | undefined) {
  const best = bestByShow(await allOwnEntries(ctx, userId));

  let episodes = 0, minutes = 0, series = 0, films = 0, finishedSeries = 0, finishedFilms = 0, dropped = 0;
  const watching: { title: string; posterPath?: string; at: number }[] = [];
  let mostBinged: { title: string; posterPath?: string; backdropPath?: string; episodes: number } | null = null;
  const favourites: { title: string; posterPath?: string; rating?: number; episodes: number }[] = [];
  const directors = new Map<string, Maker>();
  const creators = new Map<string, Maker>();
  let deepCut: (Card & { votes: number }) | null = null;
  const ratings: number[] = [];
  const genres = new Map<string, { label: string; count: number }>();
  const decades = new Map<string, { label: string; count: number }>();
  const services = new Map<string, { name: string; logoPath?: string; count: number }>();

  const rows = await inBatches([...best.values()], 500, async (e) => ({
    e,
    show: await ctx.db.get(e.showId),
    here: region && e.status !== "dropped" ? await regionOf(ctx, e.showId, region) : undefined,
  }));
  for (const { e, show, here } of rows) {
    if (!show) continue;
    if (e.status === "dropped") dropped++;
    if (e.status === "watching") watching.push({ title: show.title, posterPath: show.posterPath, at: e.updatedAt });
    const card = { title: show.title, posterPath: show.posterPath };
    if (isSeen(e)) {
      favourites.push({ ...card, rating: e.rating, episodes: show.type === "tv" ? episodesWatched(e, show.seasons) : 0 });
      const makers = show.type === "tv" ? creators : directors;
      for (const name of show.credits?.makers ?? []) {
        const m = makers.get(name) ?? { name, count: 0, shows: [] };
        makers.set(name, { name, count: m.count + 1, shows: [...m.shows, card] });
      }
      if (show.voteCount > 0 && show.voteCount < DEEP_CUT_VOTES && (!deepCut || show.voteCount < deepCut.votes)) {
        deepCut = { ...card, votes: show.voteCount };
      }
    }
    if (show.type === "tv") {
      series++;
      if (e.status === "finished") finishedSeries++;
      const n = episodesWatched(e, show.seasons);
      episodes += n;
      minutes += n * (show.runtime ?? EPISODE_MINUTES);
      if (n > 0 && (!mostBinged || n > mostBinged.episodes)) {
        mostBinged = { title: show.title, posterPath: show.posterPath, backdropPath: show.backdropPath, episodes: n };
      }
    } else {
      films++;
      if (e.status === "finished") {
        finishedFilms++;
        minutes += show.runtime ?? FILM_MINUTES;
      }
    }
    if (e.rating) ratings.push(e.rating);
    countGenres(genres, show);
    if (show.year) {
      const label = `${show.year.slice(0, 3)}0s`;
      decades.set(label, { label, count: (decades.get(label)?.count ?? 0) + 1 });
    }
    for (const p of here?.items ?? []) {
      if (!p.kinds.includes("Stream")) continue;
      services.set(p.name, { name: p.name, logoPath: p.logoPath, count: (services.get(p.name)?.count ?? 0) + 1 });
    }
  }

  const reviews = await ctx.db.query("reviews").withIndex("by_user", (q) => q.eq("userId", userId)).take(PER_LIST);
  return {
    tracked: best.size,
    series,
    films,
    finishedSeries,
    finishedFilms,
    dropped,
    episodes,
    minutes,
    mostBinged,
    // Highest rated first, then the most episodes watched.
    topPicks: favourites
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.episodes - a.episodes)
      .slice(0, 5)
      .map(({ title, posterPath, rating }) => ({ title, posterPath, rating })),
    director: favourite(directors),
    creator: favourite(creators),
    deepCut,
    avgRating: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
    rated: ratings.length,
    topGenres: top(genres, 3),
    genreCount: genres.size,
    watching: watching.length,
    // The three most recently touched, for the "on the go" slide.
    watchingNow: watching.sort((a, b) => b.at - a.at).slice(0, 3).map(({ title, posterPath }) => ({ title, posterPath })),
    decade: top(decades, 1)[0]?.label ?? null,
    services: top(services, 3),
    loves: reviews.filter((r) => r.verdict === "love").length,
    hates: reviews.filter((r) => r.verdict === "hate").length,
  };
}

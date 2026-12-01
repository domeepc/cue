import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { MAX_LISTS } from "./lists";
import { genreLabel } from "./tmdbMap";

// Used when TMDB has no length: a typical drama episode, a typical feature film.
const EPISODE_MINUTES = 42;
const FILM_MINUTES = 110;
const PER_LIST = 1000; // shortcut: entries past this per list are left out of the stats; fine for hand-made lists

/** Episodes watched, from the entry's place and the season sizes. Finished means all of them. */
export function episodesWatched(e: Pick<Doc<"entries">, "status" | "season" | "episode">, seasons: number[] | undefined) {
  if (!seasons?.length) return 0;
  const total = seasons.reduce((a, b) => a + b, 0);
  if (e.status === "finished") return total;
  const before = seasons.slice(0, Math.max(0, e.season - 1)).reduce((a, b) => a + b, 0);
  return Math.min(total, before + e.episode);
}

const top = <T,>(counts: Map<string, T & { count: number }>, n: number) => [...counts.values()].sort((a, b) => b.count - a.count).slice(0, n);

/**
 * The viewer's "Wrapped": everything they've tracked, summed up. A show on several lists counts once,
 * at its furthest progress. Null when signed out.
 */
export const wrapped = query({
  args: { region: v.optional(v.string()) },
  handler: async (ctx, { region }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const best = new Map<Id<"shows">, Doc<"entries">>();
    const lists = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(MAX_LISTS);
    for (const list of lists) {
      for (const e of await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).take(PER_LIST)) {
        const prev = best.get(e.showId);
        const rank = (x: Doc<"entries">) => (x.status === "finished" ? Infinity : x.season * 10_000 + x.episode);
        if (!prev || rank(e) > rank(prev) || (rank(e) === rank(prev) && (e.rating ?? 0) > (prev.rating ?? 0))) best.set(e.showId, e);
      }
    }

    let episodes = 0, minutes = 0, series = 0, films = 0, finishedSeries = 0, finishedFilms = 0, dropped = 0;
    let mostBinged: { title: string; posterPath?: string; backdropPath?: string; episodes: number } | null = null;
    let favorite: { title: string; posterPath?: string; rating: number } | null = null;
    const ratings: number[] = [];
    const genres = new Map<string, { label: string; count: number }>();
    const decades = new Map<string, { label: string; count: number }>();
    const services = new Map<string, { name: string; logoPath?: string; count: number }>();

    for (const [showId, e] of best) {
      const show = await ctx.db.get(showId);
      if (!show) continue;
      if (e.status === "dropped") dropped++;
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
      if (e.rating) {
        ratings.push(e.rating);
        if (!favorite || e.rating > favorite.rating) favorite = { title: show.title, posterPath: show.posterPath, rating: e.rating };
      }
      for (const id of new Set((show.genres ?? []).map((g) => genreLabel(g, show.type)).filter(Boolean) as string[])) {
        genres.set(id, { label: id, count: (genres.get(id)?.count ?? 0) + 1 });
      }
      if (show.year) {
        const label = `${show.year.slice(0, 3)}0s`;
        decades.set(label, { label, count: (decades.get(label)?.count ?? 0) + 1 });
      }
      if (region && e.status !== "dropped") {
        for (const p of show.regions?.[region]?.items ?? []) {
          if (!p.kinds.includes("Stream")) continue;
          services.set(p.name, { name: p.name, logoPath: p.logoPath, count: (services.get(p.name)?.count ?? 0) + 1 });
        }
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
      favorite,
      avgRating: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
      rated: ratings.length,
      topGenres: top(genres, 3),
      decade: top(decades, 1)[0]?.label ?? null,
      services: top(services, 3),
      loves: reviews.filter((r) => r.verdict === "love").length,
      hates: reviews.filter((r) => r.verdict === "hate").length,
    };
  },
});

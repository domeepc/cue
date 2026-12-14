import { ConvexError, v } from "convex/values";
import { nextEpisode } from "../src/lib/format";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalAction, internalMutation, internalQuery, mutation, query, type QueryCtx } from "./_generated/server";
import { requireUser } from "./lib";
import { MAX_LISTS } from "./listHelpers";
import { loadSeasonEpisodes, refreshShow } from "./tmdb";
import type { Episode } from "./tmdbMap";

// The server POSTs to the endpoint, so only real browser push services are accepted (no SSRF).
const PUSH_SERVICE = /^https:\/\/([\w-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;
const PER_LIST = 1000;
const RANK = { watching: 3, want: 2, finished: 1, dropped: 0 } as const;

type Place = Pick<Doc<"entries">, "status" | "season" | "episode">;

/** What to tell someone about a show today, or null. One message per show: release, then season, then episode. */
export function notice(show: Doc<"shows">, e: Place, episodes: Episode[] | undefined, today: string) {
  if (e.status === "dropped") return null;
  if (e.status === "want" && show.releaseDate === today) return show.type === "movie" ? "Out today." : "Premieres today.";
  if (show.type !== "tv") return null;
  const latest = show.latestSeason;
  if (latest && latest.n > 1 && latest.airDate === today) return `Season ${latest.n} starts today.`;
  if (e.status !== "watching") return null;
  const ep = episodes?.find((x) => x.airDate === today);
  if (!ep) return null;
  const season = show.seasons?.length ?? 1; // episodes are always the latest season's
  const next = nextEpisode(e, show.seasons);
  const resume = next && (next.season !== season || next.episode !== ep.n) ? ` Continue where you left off: S${next.season}E${next.episode}.` : "";
  return `New episode S${season}E${ep.n} is out.${resume}`;
}

/** Everyone with notifications on: their devices and, per show, their furthest-along entry across their own lists. */
async function subscribers(ctx: QueryCtx) {
  // shortcut: reads every subscription in one query; batch it once there are more than a few hundred users.
  const subs = await ctx.db.query("pushSubs").collect();
  const byUser = new Map<Id<"users">, Doc<"pushSubs">[]>();
  for (const s of subs) byUser.set(s.userId, [...(byUser.get(s.userId) ?? []), s]);
  return Promise.all(
    [...byUser].map(async ([userId, devices]) => {
      const entries = new Map<string, Doc<"entries">>();
      for (const list of await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(MAX_LISTS * 2)) {
        for (const e of await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).take(PER_LIST)) {
          const had = entries.get(e.showId);
          if (!had || RANK[e.status] > RANK[had.status]) entries.set(e.showId, e);
        }
      }
      return { devices, entries: [...entries.values()].filter((e) => e.status !== "dropped") };
    }),
  );
}

/** Shows to refresh from TMDB before checking, and whether their latest season's episodes are needed. */
export const toRefresh = internalQuery({
  args: {},
  handler: async (ctx) => {
    const shows = new Map<Id<"shows">, boolean>();
    for (const { entries } of await subscribers(ctx)) {
      for (const e of entries) shows.set(e.showId, shows.get(e.showId) || e.status === "watching");
    }
    return [...shows].map(([id, watching]) => ({ id, watching }));
  },
});

/** Today's messages, one per device and show. */
export const due = internalQuery({
  args: { today: v.string() },
  handler: async (ctx, { today }) => {
    const out = [];
    for (const { devices, entries } of await subscribers(ctx)) {
      for (const e of entries) {
        const show = await ctx.db.get(e.showId);
        if (!show) continue;
        const season = show.seasons?.length;
        const cache =
          e.status === "watching" && season
            ? await ctx.db.query("seasonCache").withIndex("by_show_season", (q) => q.eq("showId", show._id).eq("season", season)).unique()
            : null;
        const body = notice(show, e, cache?.episodes, today);
        if (!body) continue;
        const payload = JSON.stringify({ title: show.title, body, url: `/show/${show._id}`, tag: `${show._id}:${today}` });
        for (const d of devices) out.push({ endpoint: d.endpoint, p256dh: d.p256dh, auth: d.auth, payload });
      }
    }
    return out;
  },
});

/** Daily: refresh the shows people follow, then push today's releases, premieres and new episodes. */
export const daily = internalAction({
  args: {},
  handler: async (ctx) => {
    // shortcut: "today" is the UTC date; TMDB dates are local to the release country, so a few alerts land a day off.
    const today = new Date().toISOString().slice(0, 10);
    for (const { id, watching } of await ctx.runQuery(internal.notify.toRefresh, {})) {
      try {
        await refreshShow(ctx, id);
        const show = watching ? await ctx.runQuery(internal.tmdb.getShow, { id }) : null;
        if (show?.seasons?.length) await loadSeasonEpisodes(ctx, id, show.seasons.length);
      } catch (err) {
        console.error(`notify: refresh ${id} failed`, err); // stale data for one show beats no alerts for anyone
      }
    }
    const messages = await ctx.runQuery(internal.notify.due, { today });
    if (!messages.length) return null;
    const gone: string[] = await ctx.runAction(internal.webpush.send, { messages });
    if (gone.length) await ctx.runMutation(internal.notify.drop, { endpoints: gone });
    return null;
  },
});

/** Removes devices the push service says are gone (app removed, permission revoked). */
export const drop = internalMutation({
  args: { endpoints: v.array(v.string()) },
  handler: async (ctx, { endpoints }) => {
    for (const endpoint of endpoints) {
      const hit = await ctx.db.query("pushSubs").withIndex("by_endpoint", (q) => q.eq("endpoint", endpoint)).unique();
      if (hit) await ctx.db.delete(hit._id);
    }
    return null;
  },
});

/** The public VAPID key the browser needs to subscribe; null until the deployment has one. */
export const vapidKey = query({ args: {}, handler: () => process.env.VAPID_PUBLIC_KEY ?? null });

/** Saves this device's subscription for the signed-in user. A device that switched accounts moves to the new one. */
export const subscribe = mutation({
  args: { endpoint: v.string(), p256dh: v.string(), auth: v.string() },
  handler: async (ctx, sub) => {
    const userId = await requireUser(ctx);
    if (sub.endpoint.length > 1000 || !PUSH_SERVICE.test(sub.endpoint)) throw new ConvexError("This browser's push service isn't supported.");
    if (sub.p256dh.length > 200 || sub.auth.length > 100) throw new ConvexError("Invalid push subscription.");
    const hit = await ctx.db.query("pushSubs").withIndex("by_endpoint", (q) => q.eq("endpoint", sub.endpoint)).unique();
    if (hit) await ctx.db.patch(hit._id, { ...sub, userId });
    else await ctx.db.insert("pushSubs", { ...sub, userId });
    return null;
  },
});

export const unsubscribe = mutation({
  args: { endpoint: v.string() },
  handler: async (ctx, { endpoint }) => {
    const userId = await requireUser(ctx);
    const hit = await ctx.db.query("pushSubs").withIndex("by_endpoint", (q) => q.eq("endpoint", endpoint)).unique();
    if (hit?.userId === userId) await ctx.db.delete(hit._id);
    return null;
  },
});

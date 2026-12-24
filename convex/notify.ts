import { ConvexError, v } from "convex/values";
import { nextEpisode } from "../src/lib/format";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalAction, internalMutation, internalQuery, mutation, query, type QueryCtx } from "./_generated/server";
import { inBatches, PER_LIST, requireUser } from "./lib";
import { MAX_LISTS } from "./listHelpers";
import { loadSeasonEpisodes, refreshShow } from "./tmdb";
import type { Episode } from "./tmdbMap";

// The server POSTs to the endpoint, so only real browser push services are accepted (no SSRF).
// Chrome Beta, Dev and Canary use jmt17.google.com in place of fcm.googleapis.com.
const PUSH_SERVICE = /^https:\/\/([\w-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|jmt17\.google\.com|push\.services\.mozilla\.com|push\.helium\.computer|notify\.windows\.com)\//;
const PER_RUN = 200; // shows refreshed per run of the daily job, far inside Convex's 30-minute limit on one action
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

/** Everyone with notifications on. The daily check then reads one person per query, to stay within Convex's per-query limits. */
export const subscribers = internalQuery({
  args: {},
  handler: async (ctx) => {
    // shortcut: reads every subscription in one query; paginate once there are tens of thousands of devices.
    const subs = await ctx.db.query("pushSubs").collect();
    return [...new Set(subs.map((s) => s.userId))];
  },
});

/** A person's furthest-along entry per show across their own lists, without dropped shows. */
async function followedEntries(ctx: QueryCtx, userId: Id<"users">) {
  const entries = new Map<Id<"shows">, Doc<"entries">>();
  for (const list of await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(MAX_LISTS * 2)) {
    for (const e of await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).take(PER_LIST)) {
      const had = entries.get(e.showId);
      if (!had || RANK[e.status] > RANK[had.status]) entries.set(e.showId, e);
    }
  }
  return [...entries.values()].filter((e) => e.status !== "dropped");
}

/** One person's shows to refresh from TMDB before checking, and whether their latest season's episodes are needed. */
export const toRefresh = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => (await followedEntries(ctx, userId)).map((e) => ({ id: e.showId, watching: e.status === "watching" })),
});

/** One person's messages for today, one per device and show. */
export const due = internalQuery({
  args: { userId: v.id("users"), today: v.string() },
  handler: async (ctx, { userId, today }) => {
    const devices = await ctx.db.query("pushSubs").withIndex("by_user", (q) => q.eq("userId", userId)).take(100);
    const out = [];
    for (const e of await followedEntries(ctx, userId)) {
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
    return out;
  },
});

/**
 * Daily: refresh the shows people follow, then push today's releases, premieres and new episodes. Refreshes PER_RUN
 * shows, then schedules itself with the `rest`; the last run sends the alerts, so a long refresh can't time them out.
 */
export const daily = internalAction({
  args: { rest: v.optional(v.array(v.object({ id: v.id("shows"), watching: v.boolean() }))) },
  handler: async (ctx, { rest }) => {
    // shortcut: "today" is the UTC date; TMDB dates are local to the release country, so a few alerts land a day off.
    const today = new Date().toISOString().slice(0, 10);
    const userIds: Id<"users">[] = await ctx.runQuery(internal.notify.subscribers, {});
    if (!rest) {
      const shows = new Map<Id<"shows">, boolean>();
      for (const userId of userIds) {
        try {
          for (const s of await ctx.runQuery(internal.notify.toRefresh, { userId })) shows.set(s.id, shows.get(s.id) || s.watching);
        } catch (err) {
          console.error(`notify: shows of ${userId} failed`, err); // one person's trouble mustn't cost the others their alerts
        }
      }
      rest = [...shows].map(([id, watching]) => ({ id, watching }));
    }
    await inBatches(rest.slice(0, PER_RUN), 5, async ({ id, watching }) => {
      try {
        await refreshShow(ctx, "daily", id);
        const show = watching ? await ctx.runQuery(internal.tmdb.getShow, { id }) : null;
        if (show?.seasons?.length) await loadSeasonEpisodes(ctx, "daily", id, show.seasons.length);
      } catch (err) {
        console.error(`notify: refresh ${id} failed`, err); // stale data for one show beats no alerts for anyone
      }
    });
    if (rest.length > PER_RUN) {
      // shortcut: Convex arrays hold 8192 items; store the queue in a table if people follow more shows than that.
      await ctx.scheduler.runAfter(0, internal.notify.daily, { rest: rest.slice(PER_RUN) });
      return null;
    }
    for (const userId of userIds) {
      try {
        const messages = await ctx.runQuery(internal.notify.due, { userId, today });
        if (!messages.length) continue;
        const gone: string[] = await ctx.runAction(internal.webpush.send, { messages });
        if (gone.length) await ctx.runMutation(internal.notify.drop, { endpoints: gone });
      } catch (err) {
        console.error(`notify: alerts for ${userId} failed`, err);
      }
    }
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
    if (sub.endpoint.length > 1000 || !PUSH_SERVICE.test(sub.endpoint)) {
      // Host only: the rest of the URL is the device's secret address.
      console.warn("notify: refused push host", sub.endpoint.split("/")[2]?.slice(0, 100), "length", sub.endpoint.length);
      throw new ConvexError("This browser's push service isn't supported.");
    }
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

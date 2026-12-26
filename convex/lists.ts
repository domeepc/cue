import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { nextEpisode } from "../src/lib/format";
import { internal } from "./_generated/api";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { cleanName, inBatches, lean, liveFollows, makeToken, PER_LIST, regionOf, requireOwnList, requireShow, requireUser } from "./lib";
import { status } from "./schema";
import { allOwnEntries, bestByShow, createList, defaultListId, MAX_LISTS, ownEntriesForShow, progressOf, requireAired, requireRoom, setProgress, withSharedProgress } from "./listHelpers";

/** The signed-in user's lists with follower counts; null when signed out. Entry counts come from myEntries. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const lists = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(MAX_LISTS * 2);
    return Promise.all(lists.map(async (l) => ({ ...l, followers: (await liveFollows(ctx, l)).length })));
  },
});

/** Every entry the user has, for the in-list checkmarks and the details panel. */
// shortcut: reads all of a user's entries per change, fine for hundreds of shows; index by user if lists grow to thousands.
export const myEntries = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const all = await allOwnEntries(ctx, userId);
    return withSharedProgress(all, bestByShow(all));
  },
});

export type ListShow = Omit<Doc<"shows">, "overview" | "backdropPath" | "credits">;

/** One owned list with its shows, for the My lists screen. Progress is the stored row's; the client merges the shared progress from `myEntries`. Shows carry only what a row needs: it's all re-sent on every change. */
export const entries = query({
  args: { listId: v.id("lists"), region: v.optional(v.string()) },
  handler: async (ctx, { listId, region }) => {
    await requireOwnList(ctx, listId);
    const own = await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", listId)).take(PER_LIST);
    const slim = async (s: Doc<"shows"> | null): Promise<ListShow | null> => {
      if (!s) return null;
      const { overview: _o, backdropPath: _b, credits: _c, ...rest } = lean(s);
      const here = region ? await regionOf(ctx, s._id, region) : undefined;
      return here ? { ...rest, regions: { [region!]: here } } : rest;
    };
    const withShows = await Promise.all(own.map(async (e) => ({ ...e, show: await slim(await ctx.db.get(e.showId)) })));
    return withShows.filter((e) => e.show !== null).sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => createList(ctx, await requireUser(ctx), name),
});

export const rename = mutation({
  args: { listId: v.id("lists"), name: v.string() },
  handler: async (ctx, { listId, name }) => {
    await requireOwnList(ctx, listId);
    await ctx.db.patch(listId, { name: cleanName(name) });
  },
});

export const remove = mutation({
  args: { listId: v.id("lists") },
  handler: async (ctx, { listId }) => {
    await requireOwnList(ctx, listId);
    for (const table of ["entries", "follows"] as const) {
      const rows = await ctx.db.query(table).withIndex("by_list", (q) => q.eq("listId", listId)).take(PER_LIST);
      await Promise.all(rows.map((r) => ctx.db.delete(r._id)));
    }
    await ctx.db.delete(listId);
  },
});

/** Adds a show to a list (the first list, created as "Watchlist" if the user has none). */
export const add = mutation({
  args: { showId: v.id("shows"), listId: v.optional(v.id("lists")), region: v.optional(v.string()) },
  handler: async (ctx, { showId, listId, region }) => {
    const userId = await requireUser(ctx);
    const show = await requireShow(ctx, showId);
    if (listId) await requireOwnList(ctx, listId);
    listId ??= await defaultListId(ctx, userId);
    const existing = await ctx.db
      .query("entries")
      .withIndex("by_list_show", (q) => q.eq("listId", listId).eq("showId", showId))
      .unique();
    if (existing) return existing._id;
    await requireRoom(ctx, listId);
    if (show.type === "tv" && !show.seasons?.length) await ctx.scheduler.runAfter(0, internal.tmdb.refreshAdded, { id: showId, userId, region });
    return ctx.db.insert("entries", { listId, showId, ...(await progressOf(ctx, userId, showId)), updatedAt: Date.now() });
  },
});

async function requireOwnEntry(ctx: MutationCtx, entryId: Id<"entries">) {
  const entry = await ctx.db.get(entryId);
  if (!entry) throw new ConvexError("That show is no longer on this list. Reload to see the latest.");
  await requireOwnList(ctx, entry.listId);
  return entry;
}

const int = (n: number, min: number, max: number, what: string) => {
  if (!Number.isInteger(n) || n < min || n > max) throw new ConvexError(`${what} must be a whole number from ${min} to ${max}.`);
  return n;
};

export const update = mutation({
  args: {
    entryId: v.id("entries"),
    status: v.optional(status),
    season: v.optional(v.number()),
    episode: v.optional(v.number()),
    rating: v.optional(v.union(v.number(), v.null())),
  },
  handler: async (ctx, { entryId, rating, ...patch }) => {
    const entry = await requireOwnEntry(ctx, entryId);
    if (patch.season !== undefined) int(patch.season, 1, 200, "Season");
    if (patch.episode !== undefined) int(patch.episode, 0, 5000, "Episode");
    // A new place sets the status too: the last episode finishes the show, any other means you're watching it.
    // Only a show you want to watch, still at its very start, stays as it is.
    const place = { season: patch.season ?? entry.season, episode: patch.episode ?? entry.episode };
    const moved = place.season > 1 || place.episode > 0;
    const placed = patch.season !== undefined || patch.episode !== undefined;
    const show = placed ? await ctx.db.get(entry.showId) : null;
    if (patch.status !== "finished" && patch.status !== "want") requireAired(show, place); // those two set their own place
    if (!patch.status && placed && (entry.status !== "want" || moved)) {
      const seasons = show?.seasons;
      patch.status = seasons?.length && !nextEpisode(place, seasons) ? "finished" : "watching";
    }
    // The change applies to the show on all of the user's lists, not just this one.
    const list = (await ctx.db.get(entry.listId))!;
    await setProgress(ctx, list.ownerId, entry.showId, {
      ...patch,
      ...(rating !== undefined ? { rating: rating === null ? undefined : int(rating, 1, 10, "Rating") } : {}),
    });
  },
});

/** Fewer raters than this and the average could give away one person's private rating. */
export const MIN_CUE_RATINGS = 3;

/** Cue's own score for a show: the average of its users' 1–10 ratings, one per person. Null until enough people rated. */
export const cueRating = query({
  args: { showId: v.id("shows") },
  handler: async (ctx, { showId }) => {
    // shortcut: averages the first 1000 rated entries; move to @convex-dev/aggregate if a show gets more.
    const rows = await ctx.db.query("entries").withIndex("by_show_rating", (q) => q.eq("showId", showId).gte("rating", 1)).take(1000);
    // A person's rating is the same on all their lists, so count each owner once.
    const byOwner = new Map<Id<"users">, number>();
    const owners = await inBatches(rows, 500, async (e) => {
      const list = await ctx.db.get(e.listId);
      return list && (await ctx.db.get(list.ownerId));
    });
    for (const [i, e] of rows.entries()) {
      const owner = owners[i];
      // Anonymous sessions cost nothing to make, so (as with reviews) only real accounts count.
      if (owner && !owner.isAnonymous) byOwner.set(owner._id, Math.max(byOwner.get(owner._id) ?? 0, e.rating!));
    }
    if (byOwner.size < MIN_CUE_RATINGS) return null;
    const sum = [...byOwner.values()].reduce((a, b) => a + b, 0);
    return { rating: Math.round((sum / byOwner.size) * 10) / 10, count: byOwner.size };
  },
});

/** Takes a show off all of the user's lists, e.g. un-ticking it on Discover. */
export const removeShow = mutation({
  args: { showId: v.id("shows") },
  handler: async (ctx, { showId }) => {
    const userId = await requireUser(ctx);
    const removed = await ownEntriesForShow(ctx, userId, showId);
    for (const e of removed) await ctx.db.delete(e._id);
    return removed.map(snapshot);
  },
});

export const removeEntry = mutation({
  args: { entryId: v.id("entries") },
  handler: async (ctx, { entryId }) => {
    const entry = await requireOwnEntry(ctx, entryId);
    await ctx.db.delete(entryId);
    return [snapshot(entry)];
  },
});

// What a remove hands back so Undo can put the rows back as they were.
const snapshot = ({ listId, showId, status, season, episode, rating }: Doc<"entries">) => ({ listId, showId, status, season, episode, rating });

/** Undo for removeShow/removeEntry: re-adds the rows, checked as add and update would check them. */
export const restore = mutation({
  args: {
    entries: v.array(
      v.object({ listId: v.id("lists"), showId: v.id("shows"), status, season: v.number(), episode: v.number(), rating: v.optional(v.number()) }),
    ),
  },
  handler: async (ctx, { entries }) => {
    for (const e of entries) {
      await requireOwnList(ctx, e.listId);
      if (!(await ctx.db.get(e.showId))) throw new ConvexError("This show is no longer available, so it can't be put back.");
      int(e.season, 1, 200, "Season");
      int(e.episode, 0, 5000, "Episode");
      if (e.rating !== undefined) int(e.rating, 1, 10, "Rating");
      const existing = await ctx.db
        .query("entries")
        .withIndex("by_list_show", (q) => q.eq("listId", e.listId).eq("showId", e.showId))
        .unique();
      if (existing) continue;
      await requireRoom(ctx, e.listId);
      await ctx.db.insert("entries", { ...e, updatedAt: Date.now() });
    }
  },
});

export const setSharing = mutation({
  args: {
    listId: v.id("lists"),
    visibility: v.optional(v.union(v.literal("private"), v.literal("link"))),
    access: v.optional(v.union(v.literal("view"), v.literal("edit"))),
    showProgress: v.optional(v.boolean()),
    showRatings: v.optional(v.boolean()),
    includeDropped: v.optional(v.boolean()),
  },
  handler: async (ctx, { listId, ...patch }) => {
    await requireOwnList(ctx, listId);
    await ctx.db.patch(listId, patch);
  },
});

/** New token: the old link stops working and everyone who joined through it loses access. */
export const resetLink = mutation({
  args: { listId: v.id("lists") },
  handler: async (ctx, { listId }) => {
    await requireOwnList(ctx, listId);
    // Follows past PER_LIST are left behind, which is harmless: the token changes, so they no longer match.
    const follows = await ctx.db.query("follows").withIndex("by_list", (q) => q.eq("listId", listId)).take(PER_LIST);
    await Promise.all(follows.map((f) => ctx.db.delete(f._id)));
    await ctx.db.patch(listId, { shareToken: makeToken() });
  },
});

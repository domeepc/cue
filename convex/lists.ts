import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { cleanName, lean, liveFollows, makeToken, MAX_ENTRIES, PER_LIST, requireOwnList, requireShow, requireUser } from "./lib";
import { status } from "./schema";

export const MAX_LISTS = 50;

const PROGRESS_KEYS = ["status", "season", "episode", "rating"] as const;
type Progress = Pick<Doc<"entries">, (typeof PROGRESS_KEYS)[number]>;
const NOT_STARTED: Progress = { status: "want", season: 1, episode: 0 };

/**
 * Watch progress belongs to a person and a show, not to a list: every list that has the show shows the same
 * status, place and rating. These are the user's own entries for one show, across all their lists.
 */
export async function ownEntriesForShow(ctx: QueryCtx, userId: Id<"users">, showId: Id<"shows">) {
  const lists = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(MAX_LISTS);
  const out: Doc<"entries">[] = [];
  for (const l of lists) {
    const e = await ctx.db.query("entries").withIndex("by_list_show", (q) => q.eq("listId", l._id).eq("showId", showId)).unique();
    if (e) out.push(e);
  }
  return out;
}

/**
 * The user's progress on a show when their entries disagree (data from before progress was shared, or lists merged
 * at sign-in): the one furthest along, so nobody loses a "Finished". Ties go to the higher rating, then the newest.
 */
const rank = (e: Doc<"entries">) => (e.status === "finished" ? Infinity : e.season * 10_000 + e.episode);
export const furthest = (entries: Doc<"entries">[]) =>
  entries.reduce<Doc<"entries"> | undefined>(
    (a, e) =>
      !a || rank(e) > rank(a) || (rank(e) === rank(a) && ((e.rating ?? 0) > (a.rating ?? 0) || ((e.rating ?? 0) === (a.rating ?? 0) && e.updatedAt > a.updatedAt)))
        ? e
        : a,
    undefined,
  );

/** The user's furthest entry per show across all their lists. */
export function bestByShow(entries: Doc<"entries">[]) {
  const best = new Map<Id<"shows">, Doc<"entries">>();
  for (const e of entries) {
    const prev = best.get(e.showId);
    best.set(e.showId, furthest(prev ? [e, prev] : [e])!);
  }
  return best;
}

/** Shows every entry with the user's one progress per show, so all their lists agree even where stored rows don't. */
function withSharedProgress<T extends Doc<"entries">>(rows: T[], best: Map<Id<"shows">, Doc<"entries">>): T[] {
  return rows.map((e) => {
    const p = best.get(e.showId) ?? e;
    return { ...e, status: p.status, season: p.season, episode: p.episode, rating: p.rating };
  });
}

// MAX_LISTS * 2: merged accounts can exceed MAX_LISTS.
export async function allOwnEntries(ctx: QueryCtx, userId: Id<"users">) {
  const lists = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(MAX_LISTS * 2);
  return (await Promise.all(lists.map((l) => ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", l._id)).take(PER_LIST)))).flat();
}

/** Throws when the list is full, so deleting an account can always remove every entry. Call before inserting a new entry. */
export async function requireRoom(ctx: QueryCtx, listId: Id<"lists">) {
  const rows = await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", listId)).take(MAX_ENTRIES);
  if (rows.length >= MAX_ENTRIES) throw new ConvexError(`A list can hold up to ${MAX_ENTRIES} shows.`);
}

/** The user's first list, created as "Watchlist" if they have none. */
export async function defaultListId(ctx: MutationCtx, userId: Id<"users">) {
  const first = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).first();
  return first?._id ?? createList(ctx, userId, "Watchlist");
}

/** Where a new entry starts: wherever the user already is with this show, else not started. */
export async function progressOf(ctx: QueryCtx, userId: Id<"users">, showId: Id<"shows">): Promise<Progress> {
  const e = furthest(await ownEntriesForShow(ctx, userId, showId));
  return e ? { status: e.status, season: e.season, episode: e.episode, rating: e.rating } : NOT_STARTED;
}

async function endPlace(ctx: MutationCtx, showId: Id<"shows">, status: Progress["status"] | undefined) {
  if (status === "want") return { season: 1, episode: 0 };
  if (status !== "finished") return {};
  const seasons = (await ctx.db.get(showId))?.seasons;
  return seasons?.length ? { season: seasons.length, episode: seasons[seasons.length - 1] } : {};
}

/** Writes progress to every one of the user's entries for the show, so marking it once is enough. */
export async function setProgress(ctx: MutationCtx, userId: Id<"users">, showId: Id<"shows">, patch: Partial<Progress>) {
  // Finishing a series means every episode is watched: move to the last episode of the last season.
  // Back to "want" means not started: clear the progress.
  const end = await endPlace(ctx, showId, patch.status);
  const now = Date.now();
  const entries = await ownEntriesForShow(ctx, userId, showId);
  for (const e of entries) await ctx.db.patch(e._id, { ...patch, ...end, updatedAt: now });
  return entries.length;
}

export async function createList(ctx: MutationCtx, ownerId: Id<"users">, name: string) {
  const existing = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", ownerId)).take(MAX_LISTS);
  if (existing.length >= MAX_LISTS) throw new ConvexError(`You can have up to ${MAX_LISTS} lists.`);
  return ctx.db.insert("lists", {
    ownerId,
    name: cleanName(name),
    visibility: "private",
    shareToken: makeToken(),
    showProgress: true,
    showRatings: true,
    includeDropped: false,
  });
}

/** The signed-in user's lists with counts; null when signed out. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const lists = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(MAX_LISTS * 2);
    return Promise.all(
      lists.map(async (l) => {
        const entries = await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", l._id)).take(PER_LIST);
        return { ...l, count: entries.length, followers: (await liveFollows(ctx, l)).length };
      }),
    );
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

/** One owned list with its shows, for the My lists screen. Shows carry only `region`'s services, not all ~100 countries. */
export const entries = query({
  args: { listId: v.id("lists"), region: v.optional(v.string()) },
  handler: async (ctx, { listId, region }) => {
    const { userId } = await requireOwnList(ctx, listId);
    const own = await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", listId)).take(PER_LIST);
    const rows = withSharedProgress(own, bestByShow(await allOwnEntries(ctx, userId)));
    const slim = (s: Doc<"shows"> | null): Doc<"shows"> | null => {
      if (!s) return null;
      const rest = lean(s);
      const regions = s.regions;
      const here = region && regions && Object.hasOwn(regions, region) ? regions[region] : undefined;
      return here ? { ...rest, regions: { [region!]: here } } : rest;
    };
    const withShows = await Promise.all(rows.map(async (e) => ({ ...e, show: slim(await ctx.db.get(e.showId)) })));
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
  args: { showId: v.id("shows"), listId: v.optional(v.id("lists")) },
  handler: async (ctx, { showId, listId }) => {
    const userId = await requireUser(ctx);
    await requireShow(ctx, showId);
    if (listId) await requireOwnList(ctx, listId);
    listId ??= await defaultListId(ctx, userId);
    const existing = await ctx.db
      .query("entries")
      .withIndex("by_list_show", (q) => q.eq("listId", listId).eq("showId", showId))
      .unique();
    if (existing) return existing._id;
    await requireRoom(ctx, listId);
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
    // Moving past the very start of a show you only wanted to watch means you've started it.
    const moved = (patch.season ?? entry.season) > 1 || (patch.episode ?? entry.episode) > 0;
    if (!patch.status && (patch.season !== undefined || patch.episode !== undefined) && entry.status === "want" && moved) patch.status = "watching";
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
    // shortcut: averages the first 1000 entries; move to @convex-dev/aggregate if a show gets more.
    const rows = await ctx.db.query("entries").withIndex("by_show", (q) => q.eq("showId", showId)).take(1000);
    // A person's rating is the same on all their lists, so count each owner once.
    const byOwner = new Map<Id<"users">, number>();
    for (const e of rows) {
      if (e.rating === undefined) continue;
      const list = await ctx.db.get(e.listId);
      if (list) byOwner.set(list.ownerId, Math.max(byOwner.get(list.ownerId) ?? 0, e.rating));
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

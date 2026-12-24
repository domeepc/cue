import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { inBatches, isLiveFollow, isToken, liveFollows, MAX_ENTRIES, PER_LIST, requireShow, requireUser } from "./lib";
import { allOwnEntries, bestByShow, createList, MAX_LISTS, defaultListId, progressFrom, progressOf, requireRoom, setProgress } from "./listHelpers";

/** A shared list is visible only while it is set to "link" and the token is current. */
async function listByToken(ctx: QueryCtx, token: string) {
  if (!isToken(token)) return null;
  const list = await ctx.db.query("lists").withIndex("by_token", (q) => q.eq("shareToken", token)).unique();
  return list && list.visibility === "link" ? list : null;
}

const nameOf = (user: Doc<"users"> | null, fallback: string) => (user && typeof user.name === "string" && user.name.trim()) || fallback;

async function ownerName(ctx: QueryCtx, ownerId: Id<"users">) {
  return nameOf(await ctx.db.get(ownerId), "A Cue user");
}

/** Owner, or anyone signed in once the owner lets the link edit. Throws the same message for a dead link. */
async function requireEditor(ctx: MutationCtx, token: string) {
  const userId = await requireUser(ctx);
  const list = await listByToken(ctx, token);
  if (!list) throw new ConvexError("This link no longer works.");
  if (list.ownerId !== userId && list.access !== "edit") throw new ConvexError("Only the owner can change this list.");
  return { userId, list };
}

/** Joins the list (once), so the person shows up as a member and it appears under "Shared with you". */
async function join(ctx: MutationCtx, userId: Id<"users">, list: Doc<"lists">) {
  if (list.ownerId === userId) return;
  const mine = await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).take(PER_LIST);
  if (!mine.some((f) => f.listId === list._id && f.token === list.shareToken)) {
    await ctx.db.insert("follows", { listId: list._id, userId, token: list.shareToken });
  }
}

type WatchState = "finished" | "watching";
const watchState = (e: Doc<"entries"> | undefined): WatchState | null =>
  e?.status === "finished" ? "finished" : e?.status === "watching" ? "watching" : null;

/**
 * Public read of a shared list. Returns only display fields: no list, entry or user ids, and no email.
 * Members' names and which of the list's shows they have watched are shown to everyone with the link;
 * the join button says so.
 */
// shortcut: reads every member's entries on each change; past ~600 per person in a full list it hits Convex's 32,000-document limit, move to an activity table then.
export const view = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const list = await listByToken(ctx, token);
    if (!list) return null;
    const userId = await getAuthUserId(ctx);
    const follows = await liveFollows(ctx, list);
    const people = [
      { userId: list.ownerId, owner: true },
      ...follows.filter((f) => f.userId !== list.ownerId).map((f) => ({ userId: f.userId, owner: false })),
    ];
    const members = await Promise.all(
      people.map(async (p) => ({
        name: nameOf(await ctx.db.get(p.userId), p.owner ? "A Cue user" : "Guest"),
        owner: p.owner,
        you: p.userId === userId,
        progress: bestByShow(await allOwnEntries(ctx, p.userId)),
      })),
    );
    const isMember = !!userId && people.some((p) => p.userId === userId);
    const mine = userId && !isMember ? bestByShow(await allOwnEntries(ctx, userId)) : undefined;

    const rows = (await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).take(PER_LIST))
      .filter((e) => e.status !== "dropped" || list.includeDropped)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    const shows = await inBatches(rows, 500, (e) => ctx.db.get(e.showId));
    const entries = [];
    for (const [i, e] of rows.entries()) {
      const s = shows[i];
      if (!s) continue;
      const watchers = members.flatMap((m) => {
        // The owner's switch hides their progress; their "watched" stays visible.
        const state = watchState(m.progress.get(s._id) ?? (m.owner ? e : undefined));
        return state ? [{ name: m.name, owner: m.owner, you: m.you, state }] : [];
      });
      const yours = members.find((m) => m.you)?.progress.get(s._id) ?? mine?.get(s._id);
      // The owner's place is their progress across all their lists (as the watched marks use), not this list's row,
      // which can lag behind when their lists disagree.
      const place = members[0].progress.get(s._id) ?? e;
      entries.push({
        key: s._id,
        show: { tmdbId: s.tmdbId, type: s.type, title: s.title, year: s.year, posterPath: s.posterPath, rating: s.rating, seasons: s.seasons },
        status: e.status,
        ...(list.showProgress ? { season: place.season, episode: place.episode } : {}),
        ...(list.showRatings && place.rating ? { myRating: place.rating } : {}),
        watchers,
        yours: userId ? (yours?.status ?? null) : undefined,
      });
    }
    return {
      name: list.name,
      owner: await ownerName(ctx, list.ownerId),
      isOwner: userId === list.ownerId,
      following: isMember && userId !== list.ownerId,
      access: list.access ?? "view",
      canEdit: list.access === "edit" || userId === list.ownerId,
      showProgress: list.showProgress,
      members: members.map(({ name, owner, you }) => ({ name, owner, you })),
      entries,
    };
  },
});

export const follow = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const userId = await requireUser(ctx);
    const list = await listByToken(ctx, token);
    if (!list) throw new ConvexError("This link no longer works.");
    await join(ctx, userId, list);
  },
});

export const unfollow = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const userId = await requireUser(ctx);
    const mine = await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).take(PER_LIST);
    await Promise.all(mine.filter((f) => f.token === token).map((f) => ctx.db.delete(f._id)));
  },
});

/** Adds a show to a list shared for editing. It starts where the owner already is with that show. */
export const addShow = mutation({
  args: { token: v.string(), showId: v.id("shows") },
  handler: async (ctx, { token, showId }) => {
    const { userId, list } = await requireEditor(ctx, token);
    await requireShow(ctx, showId);
    await join(ctx, userId, list);
    const existing = await ctx.db.query("entries").withIndex("by_list_show", (q) => q.eq("listId", list._id).eq("showId", showId)).unique();
    if (existing) return;
    await requireRoom(ctx, list._id);
    await ctx.db.insert("entries", { listId: list._id, showId, ...(await progressOf(ctx, list.ownerId, showId)), updatedAt: Date.now() });
  },
});

export const removeShow = mutation({
  args: { token: v.string(), showId: v.id("shows") },
  handler: async (ctx, { token, showId }) => {
    const { userId, list } = await requireEditor(ctx, token);
    await join(ctx, userId, list);
    const entry = await ctx.db.query("entries").withIndex("by_list_show", (q) => q.eq("listId", list._id).eq("showId", showId)).unique();
    if (entry) await ctx.db.delete(entry._id);
  },
});

/**
 * Marks a show on a shared list as watched (or not) for the viewer. Progress is the viewer's own and global:
 * it updates the show on all their lists, and if they don't track it yet it goes on their first list.
 * Works on view-only links too, and joins the list so the others see it.
 */
export const setWatched = mutation({
  args: { token: v.string(), showId: v.id("shows"), watched: v.boolean() },
  handler: async (ctx, { token, showId, watched }) => {
    const userId = await requireUser(ctx);
    const list = await listByToken(ctx, token);
    if (!list) throw new ConvexError("This link no longer works.");
    const onList = await ctx.db.query("entries").withIndex("by_list_show", (q) => q.eq("listId", list._id).eq("showId", showId)).unique();
    if (!onList) throw new ConvexError("That show isn't on this list any more.");
    await join(ctx, userId, list);
    const status = watched ? ("finished" as const) : ("want" as const);
    if ((await setProgress(ctx, userId, showId, { status })) > 0 || !watched) return;
    const listId = await defaultListId(ctx, userId);
    await requireRoom(ctx, listId);
    await ctx.db.insert("entries", { listId, showId, status: "want", season: 1, episode: 0, updatedAt: Date.now() });
    await setProgress(ctx, userId, showId, { status }); // fills in the last episode for a series
  },
});

/** "Shared with you": lists the viewer joined whose links still work. */
export const followed = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const mine = await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).take(PER_LIST);
    const out = [];
    for (const f of mine) {
      const list = await ctx.db.get(f.listId);
      if (list && isLiveFollow(f, list)) {
        out.push({ token: f.token, name: list.name, owner: await ownerName(ctx, list.ownerId), access: list.access ?? "view" });
      }
    }
    return out;
  },
});

/** Lists other people shared for editing that the viewer joined, and whether `showId` is on each. */
export const editable = query({
  args: { showId: v.id("shows") },
  handler: async (ctx, { showId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const mine = await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).take(PER_LIST);
    const out = [];
    for (const f of mine) {
      const list = await ctx.db.get(f.listId);
      if (!list || !isLiveFollow(f, list) || list.access !== "edit") continue;
      const has = await ctx.db.query("entries").withIndex("by_list_show", (q) => q.eq("listId", list._id).eq("showId", showId)).unique();
      out.push({ token: f.token, name: list.name, owner: await ownerName(ctx, list.ownerId), has: !!has });
    }
    return out;
  },
});

/** Copies a shared list's shows into a new list of the viewer's own, each where the viewer already is with it. */
export const saveCopy = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const userId = await requireUser(ctx);
    const list = await listByToken(ctx, token);
    if (!list) throw new ConvexError("This link no longer works.");
    const mine = bestByShow(await allOwnEntries(ctx, userId)); // read once: a lookup per show runs into Convex's query limit
    const listId = await createList(ctx, userId, `${list.name.slice(0, 52)} (copy)`);
    const rows = await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).take(MAX_ENTRIES);
    const now = Date.now();
    for (const e of rows) {
      if (e.status === "dropped" && !list.includeDropped) continue;
      await ctx.db.insert("entries", { listId, showId: e.showId, ...progressFrom(mine.get(e.showId)), updatedAt: now });
    }
    return listId;
  },
});

const FEED_DAYS = 30;
const FEED_SIZE = 40;

/**
 * The Shared page: lists you shared, lists shared with you, and what the other people in them watched lately
 * on those lists' shows. Episode numbers appear only when the list shows progress.
 */
// shortcut: reads every member's entries per list; fine for small groups, move to an activity table if it gets slow.
export const hub = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const own = (await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(MAX_LISTS * 2)).filter(
      (l) => l.visibility === "link",
    );
    const follows = await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).take(PER_LIST);
    const joined = [];
    for (const f of follows) {
      const l = await ctx.db.get(f.listId);
      if (l && isLiveFollow(f, l) && l.ownerId !== userId) joined.push(l);
    }

    const users = new Map<Id<"users">, { name: string; progress: Map<Id<"shows">, Doc<"entries">> }>();
    const person = async (id: Id<"users">, fallback: string) => {
      if (!users.has(id)) users.set(id, { name: nameOf(await ctx.db.get(id), fallback), progress: bestByShow(await allOwnEntries(ctx, id)) });
      return users.get(id)!;
    };
    const since = Date.now() - FEED_DAYS * 86_400_000;
    type Activity = { uid: Id<"users">; who: string; showId: Id<"shows">; list: string; token: string; at: number; status: "watching" | "finished"; season?: number; episode?: number };
    const activity: Activity[] = [];
    const card = async (list: Doc<"lists">) => {
      const others = (await liveFollows(ctx, list)).map((f) => f.userId).filter((id) => id !== list.ownerId);
      const people = [list.ownerId, ...others];
      const members = await Promise.all(people.map((id) => person(id, id === list.ownerId ? "A Cue user" : "Guest")));
      const all = await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).take(PER_LIST);
      const rows = all.filter((e) => e.status !== "dropped" || list.includeDropped); // as the shared view shows them
      for (const e of rows) {
        people.forEach((id, i) => {
          if (id === userId) return;
          const p = members[i].progress.get(e.showId);
          if (!p || p.updatedAt < since || (p.status !== "watching" && p.status !== "finished")) return;
          activity.push({ uid: id, who: members[i].name, showId: e.showId, list: list.name, token: list.shareToken, at: p.updatedAt, status: p.status,
            ...(list.showProgress && p.status === "watching" ? { season: p.season, episode: p.episode } : {}) });
        });
      }
      return {
        token: list.shareToken,
        name: list.name,
        owner: members[0].name,
        access: list.access ?? "view",
        count: rows.length,
        members: people.map((id, i) => ({ name: members[i].name, you: id === userId })),
      };
    };
    const byYou = [];
    for (const l of own) byYou.push(await card(l));
    const withYou = [];
    for (const l of joined) withYou.push(await card(l));

    // One line per person and show: a show on two shared lists shows up once.
    const seen = new Set<string>();
    const feed = [];
    for (const a of activity.sort((x, y) => y.at - x.at)) {
      const k = `${a.uid}|${a.showId}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const s = await ctx.db.get(a.showId);
      const { uid: _, ...rest } = a; // user ids stay on the server
      if (s) feed.push({ ...rest, title: s.title, posterPath: s.posterPath, seasons: s.seasons });
      if (feed.length >= FEED_SIZE) break;
    }
    return { byYou, withYou, feed };
  },
});

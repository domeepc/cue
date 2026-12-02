import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { requireUser } from "./lib";
import { createList, furthest, MAX_LISTS, progressOf, setProgress } from "./lists";

const MAX_MEMBERS = 50; // shortcut: watch states are shown for the owner and the first 50 people who joined
const MAX_SHARED_ENTRIES = 500; // a list people can add to can't be filled without limit
const PER_LIST = 1000;

/** A shared list is visible only while it is set to "link" and the token is current. */
async function listByToken(ctx: QueryCtx, token: string) {
  if (!/^[\w-]{16,64}$/.test(token)) return null;
  const list = await ctx.db.query("lists").withIndex("by_token", (q) => q.eq("shareToken", token)).unique();
  return list && list.visibility === "link" ? list : null;
}

const nameOf = (user: Doc<"users"> | null, fallback: string) => (user && typeof user.name === "string" && user.name.trim()) || fallback;

async function ownerName(ctx: QueryCtx, ownerId: Id<"users">) {
  return nameOf(await ctx.db.get(ownerId), "A Cue user");
}

/** The people in a shared list: whoever joined through the current link. */
async function memberFollows(ctx: QueryCtx, list: Doc<"lists">) {
  const follows = await ctx.db.query("follows").withIndex("by_list", (q) => q.eq("listId", list._id)).take(MAX_MEMBERS * 2);
  return follows.filter((f) => f.token === list.shareToken).slice(0, MAX_MEMBERS);
}

/** A person's progress per show across all their lists (the latest change wins where they disagree). */
// shortcut: reads all of a member's entries; fine for hand-made lists and small groups.
async function progressByShow(ctx: QueryCtx, userId: Id<"users">) {
  const map = new Map<Id<"shows">, Doc<"entries">>();
  const lists = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(MAX_LISTS);
  for (const l of lists) {
    for (const e of await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", l._id)).take(PER_LIST)) {
      const best = furthest([e, ...(map.has(e.showId) ? [map.get(e.showId)!] : [])])!;
      map.set(e.showId, best);
    }
  }
  return map;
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
  const mine = await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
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
export const view = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const list = await listByToken(ctx, token);
    if (!list) return null;
    const userId = await getAuthUserId(ctx);
    const follows = await memberFollows(ctx, list);
    const people = [
      { userId: list.ownerId, owner: true },
      ...follows.filter((f) => f.userId !== list.ownerId).map((f) => ({ userId: f.userId, owner: false })),
    ];
    const members = await Promise.all(
      people.map(async (p) => ({
        name: nameOf(await ctx.db.get(p.userId), p.owner ? "A Cue user" : "Guest"),
        owner: p.owner,
        you: p.userId === userId,
        progress: await progressByShow(ctx, p.userId),
      })),
    );
    const isMember = !!userId && people.some((p) => p.userId === userId);
    const mine = userId && !isMember ? await progressByShow(ctx, userId) : undefined;

    const rows = await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).take(PER_LIST);
    const entries = [];
    for (const e of rows.sort((a, b) => b.updatedAt - a.updatedAt)) {
      if (e.status === "dropped" && !list.includeDropped) continue;
      const s = await ctx.db.get(e.showId);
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
    const mine = await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    await Promise.all(mine.filter((f) => f.token === token).map((f) => ctx.db.delete(f._id)));
  },
});

/** Adds a show to a list shared for editing. It starts where the owner already is with that show. */
export const addShow = mutation({
  args: { token: v.string(), showId: v.id("shows") },
  handler: async (ctx, { token, showId }) => {
    const { userId, list } = await requireEditor(ctx, token);
    if (!(await ctx.db.get(showId))) throw new ConvexError("This show is no longer available. Reload and try again.");
    await join(ctx, userId, list);
    const existing = await ctx.db.query("entries").withIndex("by_list_show", (q) => q.eq("listId", list._id).eq("showId", showId)).unique();
    if (existing) return;
    const count = (await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).take(MAX_SHARED_ENTRIES)).length;
    if (count >= MAX_SHARED_ENTRIES) throw new ConvexError(`A list can hold up to ${MAX_SHARED_ENTRIES} shows.`);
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
    const first = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).first();
    const listId = first?._id ?? (await createList(ctx, userId, "Watchlist"));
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
    const mine = await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    const out = [];
    for (const f of mine) {
      const list = await ctx.db.get(f.listId);
      if (list && list.visibility === "link" && list.shareToken === f.token) {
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
    const mine = await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    const out = [];
    for (const f of mine) {
      const list = await ctx.db.get(f.listId);
      if (!list || list.visibility !== "link" || list.shareToken !== f.token || list.access !== "edit") continue;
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
    const listId = await createList(ctx, userId, `${list.name.slice(0, 52)} (copy)`);
    const rows = await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).take(PER_LIST);
    const now = Date.now();
    for (const e of rows) {
      if (e.status === "dropped" && !list.includeDropped) continue;
      await ctx.db.insert("entries", { listId, showId: e.showId, ...(await progressOf(ctx, userId, e.showId)), updatedAt: now });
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
    const own = (await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(MAX_LISTS)).filter(
      (l) => l.visibility === "link",
    );
    const follows = await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    const joined = [];
    for (const f of follows) {
      const l = await ctx.db.get(f.listId);
      if (l && l.visibility === "link" && l.shareToken === f.token && l.ownerId !== userId) joined.push(l);
    }

    const users = new Map<Id<"users">, { name: string; progress: Map<Id<"shows">, Doc<"entries">> }>();
    const person = async (id: Id<"users">, fallback: string) => {
      if (!users.has(id)) users.set(id, { name: nameOf(await ctx.db.get(id), fallback), progress: await progressByShow(ctx, id) });
      return users.get(id)!;
    };
    const since = Date.now() - FEED_DAYS * 86_400_000;
    type Activity = { uid: Id<"users">; who: string; showId: Id<"shows">; list: string; token: string; at: number; status: "watching" | "finished"; season?: number; episode?: number };
    const activity: Activity[] = [];
    const card = async (list: Doc<"lists">) => {
      const others = (await memberFollows(ctx, list)).map((f) => f.userId).filter((id) => id !== list.ownerId);
      const people = [list.ownerId, ...others];
      const members = await Promise.all(people.map((id) => person(id, id === list.ownerId ? "A Cue user" : "Guest")));
      const rows = await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).take(PER_LIST);
      for (const e of rows) {
        if (e.status === "dropped" && !list.includeDropped) continue;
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

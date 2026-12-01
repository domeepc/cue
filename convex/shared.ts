import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireUser } from "./lib";
import { createList } from "./lists";

/** A shared list is visible only while it is set to "link" and the token is current. */
async function listByToken(ctx: QueryCtx, token: string) {
  if (!/^[\w-]{16,64}$/.test(token)) return null;
  const list = await ctx.db.query("lists").withIndex("by_token", (q) => q.eq("shareToken", token)).unique();
  return list && list.visibility === "link" ? list : null;
}

async function ownerName(ctx: QueryCtx, ownerId: Parameters<QueryCtx["db"]["get"]>[0]) {
  const owner = await ctx.db.get(ownerId);
  return (owner && "name" in owner && typeof owner.name === "string" && owner.name) || "A Cue user";
}

/**
 * Public read of a shared list. Returns only display fields the owner's switches allow:
 * no list, entry or user ids, and no email.
 */
export const view = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const list = await listByToken(ctx, token);
    if (!list) return null;
    const userId = await getAuthUserId(ctx);
    const rows = await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).collect();
    const entries = [];
    for (const e of rows.sort((a, b) => b.updatedAt - a.updatedAt)) {
      if (e.status === "dropped" && !list.includeDropped) continue;
      const s = await ctx.db.get(e.showId);
      if (!s) continue;
      entries.push({
        key: s._id,
        show: { tmdbId: s.tmdbId, type: s.type, title: s.title, year: s.year, posterPath: s.posterPath, rating: s.rating, seasons: s.seasons },
        status: e.status,
        ...(list.showProgress ? { season: e.season, episode: e.episode } : {}),
        ...(list.showRatings && e.rating ? { myRating: e.rating } : {}),
      });
    }
    const follow = userId
      ? (await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).collect()).find(
          (f) => f.listId === list._id && f.token === token,
        )
      : undefined;
    return {
      name: list.name,
      owner: await ownerName(ctx, list.ownerId),
      isOwner: userId === list.ownerId,
      following: !!follow,
      showProgress: list.showProgress,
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
    if (list.ownerId === userId) return;
    const mine = await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    if (!mine.some((f) => f.listId === list._id && f.token === token)) {
      await ctx.db.insert("follows", { listId: list._id, userId, token });
    }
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

/** "Shared with you": followed lists whose links still work. */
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
        out.push({ token: f.token, name: list.name, owner: await ownerName(ctx, list.ownerId) });
      }
    }
    return out;
  },
});

/** Copies a shared list's shows into a new list of the viewer's own, all as "want". */
export const saveCopy = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const userId = await requireUser(ctx);
    const list = await listByToken(ctx, token);
    if (!list) throw new ConvexError("This link no longer works.");
    const listId = await createList(ctx, userId, `${list.name.slice(0, 52)} (copy)`);
    const rows = await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).collect();
    const now = Date.now();
    for (const e of rows) {
      if (e.status === "dropped" && !list.includeDropped) continue;
      await ctx.db.insert("entries", { listId, showId: e.showId, status: "want", season: 1, episode: 0, updatedAt: now });
    }
    return listId;
  },
});

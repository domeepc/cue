import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { makeToken, requireUser } from "./lib";
import { MAX_LISTS } from "./lists";
import { bump } from "./reviews";

const TRANSFER_TTL = 60 * 60 * 1000; // 1 h: enough to finish signing up
const BATCH = 1000; // shortcut: an anonymous account with more entries per list than this keeps the rest behind; fine for a hand-made list

/** Who is signed in: null when signed out. `anonymous` users have lists but no email or password yet. */
export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    const user = userId ? await ctx.db.get(userId) : null;
    return user ? { anonymous: user.isAnonymous === true, name: user.name ?? null } : null;
  },
});

/** Called by an anonymous user right before signing up or in: a one-time token for claimTransfer. */
export const startTransfer = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUser(ctx);
    if (!(await ctx.db.get(userId))?.isAnonymous) return null;
    const token = makeToken();
    await ctx.db.insert("transfers", { token, fromUserId: userId, expiresAt: Date.now() + TRANSFER_TTL });
    return token;
  },
});

/**
 * Run by the real account after sign-in: moves the anonymous account's lists and follows in, then deletes it.
 * Lists with a name the account already uses (usually "Watchlist") are merged into that list.
 * Only anonymous accounts can be absorbed, and each token works once, so a leaked token can't take a real account's data.
 */
export const claimTransfer = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const me = await requireUser(ctx);
    const transfer = await ctx.db.query("transfers").withIndex("by_token", (q) => q.eq("token", token)).unique();
    if (!transfer) return null;
    await ctx.db.delete(transfer._id);
    const from = await ctx.db.get(transfer.fromUserId);
    if (transfer.expiresAt < Date.now() || transfer.fromUserId === me || !from?.isAnonymous || (await ctx.db.get(me))?.isAnonymous) return null;

    // shortcut: merged accounts can end up above MAX_LISTS; creating more is still blocked until they delete some.
    const mine = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", me)).take(MAX_LISTS);
    const theirs = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", from._id)).take(MAX_LISTS);
    for (const list of theirs) {
      const same = mine.find((l) => l.name.toLowerCase() === list.name.toLowerCase());
      if (!same) {
        await ctx.db.patch(list._id, { ownerId: me });
        continue;
      }
      for (const e of await ctx.db.query("entries").withIndex("by_list", (q) => q.eq("listId", list._id)).take(BATCH)) {
        const dup = await ctx.db
          .query("entries")
          .withIndex("by_list_show", (q) => q.eq("listId", same._id).eq("showId", e.showId))
          .unique();
        if (dup) await ctx.db.delete(e._id);
        else await ctx.db.patch(e._id, { listId: same._id });
      }
      for (const f of await ctx.db.query("follows").withIndex("by_list", (q) => q.eq("listId", list._id)).take(BATCH)) await ctx.db.delete(f._id);
      await ctx.db.delete(list._id);
    }

    const already = new Set((await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", me)).take(BATCH)).map((f) => f.listId));
    for (const f of await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", from._id)).take(BATCH)) {
      const list = await ctx.db.get(f.listId);
      if (already.has(f.listId) || !list || list.ownerId === me) await ctx.db.delete(f._id);
      else await ctx.db.patch(f._id, { userId: me });
    }

    // An anonymous Wrapped link is about lists that now belong to `me`; drop it rather than expose them under it.
    const link = await ctx.db.query("wrappedLinks").withIndex("by_user", (q) => q.eq("userId", from._id)).unique();
    if (link) await ctx.db.delete(link._id);

    await deleteAuthUser(ctx, from._id);
    return null;
  },
});

/** Deletes the signed-in account and everything it owns: lists (with their entries and members), follows, reviews, Wrapped link. */
export const deleteAccount = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await requireUser(ctx);
    for (const list of await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", me)).take(MAX_LISTS * 2)) {
      for (const table of ["entries", "follows"] as const) {
        for (const r of await ctx.db.query(table).withIndex("by_list", (q) => q.eq("listId", list._id)).take(BATCH)) await ctx.db.delete(r._id);
      }
      await ctx.db.delete(list._id);
    }
    for (const f of await ctx.db.query("follows").withIndex("by_user", (q) => q.eq("userId", me)).take(BATCH)) await ctx.db.delete(f._id);
    for (const r of await ctx.db.query("reviews").withIndex("by_user", (q) => q.eq("userId", me)).take(BATCH)) {
      await ctx.db.delete(r._id);
      await bump(ctx, r.showId, r.verdict, -1);
    }
    const link = await ctx.db.query("wrappedLinks").withIndex("by_user", (q) => q.eq("userId", me)).unique();
    if (link) await ctx.db.delete(link._id);
    await deleteAuthUser(ctx, me);
    return null;
  },
});

/** Removes a user with its sign-in sessions, refresh tokens and accounts. */
async function deleteAuthUser(ctx: MutationCtx, userId: Id<"users">) {
  for (const s of await ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", userId)).take(BATCH)) {
    for (const t of await ctx.db.query("authRefreshTokens").withIndex("sessionId", (q) => q.eq("sessionId", s._id)).take(BATCH)) await ctx.db.delete(t._id);
    await ctx.db.delete(s._id);
  }
  for (const a of await ctx.db.query("authAccounts").withIndex("userIdAndProvider", (q) => q.eq("userId", userId)).take(BATCH)) {
    for (const c of await ctx.db.query("authVerificationCodes").withIndex("accountId", (q) => q.eq("accountId", a._id)).take(BATCH)) await ctx.db.delete(c._id);
    await ctx.db.delete(a._id);
  }
  await ctx.db.delete(userId);
}

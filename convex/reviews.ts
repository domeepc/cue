import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { requireShow, requireUser } from "./lib";

const verdict = v.union(v.literal("love"), v.literal("hate"));
const PAGE = 40;

/** Love/hate totals and the newest reviews for a show. Never exposes who wrote what; `mine` marks the viewer's own. */
export const forShow = query({
  args: { showId: v.id("shows") },
  handler: async (ctx, { showId }) => {
    const show = await ctx.db.get(showId);
    if (!show) return null;
    const counts = await ctx.db.query("reviewCounts").withIndex("by_show", (q) => q.eq("showId", showId)).unique();
    const me = await getAuthUserId(ctx);
    const rows = await ctx.db
      .query("reviews")
      .withIndex("by_show", (q) => q.eq("showId", showId))
      .order("desc")
      .take(PAGE);
    const mineRow = me
      ? await ctx.db.query("reviews").withIndex("by_show_user", (q) => q.eq("showId", showId).eq("userId", me)).unique()
      : null;
    const strip = (r: Doc<"reviews">) => ({ _id: r._id, verdict: r.verdict, text: r.text, updatedAt: r.updatedAt, mine: r.userId === me });
    return {
      loves: counts?.loves ?? 0,
      hates: counts?.hates ?? 0,
      mine: mineRow ? strip(mineRow) : null,
      items: rows.map(strip),
    };
  },
});

export async function bump(ctx: MutationCtx, showId: Id<"shows">, which: "love" | "hate", by: 1 | -1) {
  const row = await ctx.db.query("reviewCounts").withIndex("by_show", (q) => q.eq("showId", showId)).unique();
  const key = which === "love" ? "loves" : "hates";
  if (!row) {
    await ctx.db.insert("reviewCounts", { showId, loves: 0, hates: 0, [key]: Math.max(0, by) });
    return;
  }
  await ctx.db.patch(row._id, { [key]: Math.max(0, row[key] + by) });
}

/** Writes or replaces the viewer's review of a show. */
export const save = mutation({
  args: { showId: v.id("shows"), verdict, text: v.string() },
  handler: async (ctx, { showId, verdict, text }) => {
    const userId = await requireUser(ctx);
    // Anonymous sessions cost nothing to make, so reviews need a real account to keep spam out.
    if ((await ctx.db.get(userId))?.isAnonymous) throw new ConvexError("Create a free account to post reviews.");
    await requireShow(ctx, showId);
    const clean = text.trim().replace(/\n{3,}/g, "\n\n");
    if (clean.length < 3 || clean.length > 500) throw new ConvexError("Reviews must be 3–500 characters.");

    const existing = await ctx.db
      .query("reviews")
      .withIndex("by_show_user", (q) => q.eq("showId", showId).eq("userId", userId))
      .unique();
    if (existing) {
      if (existing.verdict !== verdict) {
        await bump(ctx, showId, existing.verdict, -1);
        await bump(ctx, showId, verdict, 1);
      }
      await ctx.db.patch(existing._id, { verdict, text: clean, updatedAt: Date.now() });
    } else {
      await ctx.db.insert("reviews", { showId, userId, verdict, text: clean, updatedAt: Date.now() });
      await bump(ctx, showId, verdict, 1);
    }
    return null;
  },
});

/** Deletes the viewer's review of a show, if any. */
export const remove = mutation({
  args: { showId: v.id("shows") },
  handler: async (ctx, { showId }) => {
    const userId = await requireUser(ctx);
    const existing = await ctx.db
      .query("reviews")
      .withIndex("by_show_user", (q) => q.eq("showId", showId).eq("userId", userId))
      .unique();
    if (!existing) return null;
    await ctx.db.delete(existing._id);
    await bump(ctx, showId, existing.verdict, -1);
    return null;
  },
});

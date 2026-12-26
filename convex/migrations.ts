import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";

/**
 * One-off: deletes every saved country of every show, in the providers table and in the legacy fields on `shows`, and
 * moves legacy `loves`/`hates` into reviewCounts. 25 shows per run, then schedules itself for the next page.
 * Providers are fetched again, for the viewer's country only, when a show is next opened.
 * Run: npx convex run migrations:cleanShowData '{"cursor":null}'   (add --prod for production)
 */
export const cleanShowData = internalMutation({
  args: { cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { cursor }) => {
    const { page, isDone, continueCursor } = await ctx.db.query("shows").paginate({ numItems: 25, cursor });
    for (const show of page) {
      for (const row of await ctx.db.query("providers").withIndex("by_show_region", (q) => q.eq("showId", show._id)).take(500)) await ctx.db.delete(row._id);
      const clear: Partial<Record<"regions" | "providers" | "loves" | "hates", undefined>> = {};
      if (show.regions || show.providers) clear.regions = clear.providers = undefined;
      if (show.loves !== undefined || show.hates !== undefined) {
        const row = await ctx.db.query("reviewCounts").withIndex("by_show", (q) => q.eq("showId", show._id)).unique();
        const loves = (row?.loves ?? 0) + (show.loves ?? 0);
        const hates = (row?.hates ?? 0) + (show.hates ?? 0);
        if (row) await ctx.db.patch(row._id, { loves, hates });
        else await ctx.db.insert("reviewCounts", { showId: show._id, loves, hates });
        clear.loves = clear.hates = undefined;
      }
      if (Object.keys(clear).length) await ctx.db.patch(show._id, clear);
    }
    if (!isDone) await ctx.scheduler.runAfter(0, internal.migrations.cleanShowData, { cursor: continueCursor });
  },
});

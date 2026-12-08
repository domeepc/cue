import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import { writeRegions } from "./lib";

/**
 * One-off: moves every show's legacy `regions` into the providers table and its `loves`/`hates` into reviewCounts,
 * 50 shows per run, then schedules itself for the next page.
 * Run: npx convex run migrations:moveShowData '{"cursor":null}'   (add --prod for production)
 * Shows with only the old Croatia-only `providers` are reset so the next visit refetches them.
 */
export const moveShowData = internalMutation({
  args: { cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { cursor }) => {
    const { page, isDone, continueCursor } = await ctx.db.query("shows").paginate({ numItems: 50, cursor });
    for (const show of page) {
      const clear: Partial<Record<"regions" | "providers" | "providersFetchedAt" | "loves" | "hates", undefined>> = {};
      if (show.regions) {
        await writeRegions(ctx, show._id, show.regions);
        clear.regions = clear.providers = undefined;
      } else if (show.providers) {
        clear.providers = clear.providersFetchedAt = undefined;
      }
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
    if (!isDone) await ctx.scheduler.runAfter(0, internal.migrations.moveShowData, { cursor: continueCursor });
  },
});

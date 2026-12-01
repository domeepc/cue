import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const showType = v.union(v.literal("tv"), v.literal("movie"));
export const status = v.union(
  v.literal("want"),
  v.literal("watching"),
  v.literal("finished"),
  v.literal("dropped"),
);

export default defineSchema({
  ...authTables,

  // Cache of TMDB data shared by all users. Only server actions write it.
  shows: defineTable({
    tmdbId: v.number(),
    type: showType,
    title: v.string(),
    year: v.optional(v.string()),
    posterPath: v.optional(v.string()),
    backdropPath: v.optional(v.string()),
    overview: v.string(),
    rating: v.number(),
    voteCount: v.number(),
    seasons: v.optional(v.array(v.number())), // episode count per season, season 1 first
    runtime: v.optional(v.number()),
    detailsFetchedAt: v.optional(v.number()),
    providers: v.optional(
      v.object({
        link: v.optional(v.string()),
        items: v.array(
          v.object({ id: v.number(), name: v.string(), logoPath: v.optional(v.string()), kinds: v.array(v.string()) }),
        ),
      }),
    ),
    providersFetchedAt: v.optional(v.number()),
  }).index("by_tmdbId", ["type", "tmdbId"]), // TMDB ids repeat across tv and movie

  // Search and browse results, so repeated queries don't hit TMDB.
  browseCache: defineTable({
    key: v.string(),
    showIds: v.array(v.id("shows")),
    fetchedAt: v.number(),
  }).index("by_key", ["key"]),

  lists: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    visibility: v.union(v.literal("private"), v.literal("link")),
    shareToken: v.string(),
    showProgress: v.boolean(),
    showRatings: v.boolean(),
    includeDropped: v.boolean(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_token", ["shareToken"]),

  entries: defineTable({
    listId: v.id("lists"),
    showId: v.id("shows"),
    status,
    season: v.number(),
    episode: v.number(),
    rating: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_list", ["listId"])
    .index("by_list_show", ["listId", "showId"]),

  // A follow holds the token it was made with, so resetting the link revokes it.
  follows: defineTable({
    listId: v.id("lists"),
    userId: v.id("users"),
    token: v.string(),
  })
    .index("by_list", ["listId"])
    .index("by_user", ["userId"]),
});

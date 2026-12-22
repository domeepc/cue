import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// One country's services for a show, merged from TMDB's stream/rent/buy groups.
export const providerSet = v.object({
  link: v.optional(v.string()),
  items: v.array(v.object({ id: v.number(), name: v.string(), logoPath: v.optional(v.string()), kinds: v.array(v.string()) })),
});

export const episode = v.object({
  n: v.number(),
  name: v.string(),
  overview: v.string(),
  airDate: v.optional(v.string()),
  stillPath: v.optional(v.string()),
  runtime: v.optional(v.number()),
  rating: v.optional(v.number()),
});

export const castMember = v.object({ id: v.number(), name: v.string(), character: v.optional(v.string()), photoPath: v.optional(v.string()) });

export const latestSeason = v.object({ n: v.number(), airDate: v.optional(v.string()) });

export const nextAir = v.object({ season: v.number(), episode: v.number(), airDate: v.string() });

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
    releaseDate: v.optional(v.string()), // YYYY-MM-DD: a film's release, a series' first episode
    posterPath: v.optional(v.string()),
    backdropPath: v.optional(v.string()),
    overview: v.string(),
    rating: v.number(),
    voteCount: v.number(),
    // A series' newest season (TMDB numbering) and its premiere, for the New / S2 soon badges. Checked daily.
    latestSeason: v.optional(latestSeason),
    latestSeasonAt: v.optional(v.number()),
    seasons: v.optional(v.array(v.number())), // episode count per season, season 1 first
    // The next episode to air, in `seasons` numbering: it and later ones can't be marked watched before its date.
    nextAir: v.optional(nextAir),
    runtime: v.optional(v.number()), // minutes: the film, or one episode of a series
    genres: v.optional(v.array(v.number())), // TMDB genre ids
    // Directors (films) or creators (series), and the network or studio. Set on every details refresh, even if empty.
    credits: v.optional(v.object({ makers: v.array(v.string()), studio: v.optional(v.string()) })),
    // TMDB episode group whose seasons we use instead of TMDB's own (see pickEpisodeGroup).
    episodeGroup: v.optional(v.string()),
    detailsFetchedAt: v.optional(v.number()),
    // shortcut: legacy, moved to the providers table by migrations.moveShowData; drop once it has run in prod.
    providers: v.optional(providerSet),
    regions: v.optional(v.record(v.string(), providerSet)),
    providersFetchedAt: v.optional(v.number()),
    // shortcut: legacy, moved to reviewCounts by migrations; drop after it ran in prod.
    loves: v.optional(v.number()),
    hates: v.optional(v.number()),
  }).index("by_tmdbId", ["type", "tmdbId"]), // TMDB ids repeat across tv and movie

  // One country's streaming services for a show. Kept off `shows` and split per country (all ~40 KB) so reads stay small.
  providers: defineTable({
    showId: v.id("shows"),
    region: v.string(), // country code, e.g. "HR"
    set: providerSet,
  }).index("by_show_region", ["showId", "region"]),

  // The show page's actors and "You may like" titles, refreshed with the details. Kept off `shows` so list reads stay small.
  extras: defineTable({
    showId: v.id("shows"),
    cast: v.array(castMember),
    similar: v.array(v.id("shows")),
  }).index("by_show", ["showId"]),

  // Review totals per show, kept in step by convex/reviews.ts (Convex has no count operator). Off `shows` so a review
  // doesn't re-run every query that read the show.
  reviewCounts: defineTable({
    showId: v.id("shows"),
    loves: v.number(),
    hates: v.number(),
  }).index("by_show", ["showId"]),

  // Anonymous love/hate reviews: one per user per show. userId is stored only to allow editing; it is never returned.
  reviews: defineTable({
    showId: v.id("shows"),
    userId: v.id("users"),
    verdict: v.union(v.literal("love"), v.literal("hate")),
    text: v.string(),
    updatedAt: v.number(),
  })
    .index("by_show", ["showId", "updatedAt"])
    .index("by_show_user", ["showId", "userId"])
    .index("by_user", ["userId"]),

  // A season's episodes from TMDB, refreshed daily. Numbering follows the show's `seasons`.
  seasonCache: defineTable({
    showId: v.id("shows"),
    season: v.number(),
    episodes: v.array(episode),
    fetchedAt: v.number(),
  }).index("by_show_season", ["showId", "season"]),

  // Search and browse results, so repeated queries don't hit TMDB.
  browseCache: defineTable({
    key: v.string(),
    showIds: v.array(v.id("shows")),
    fetchedAt: v.number(),
  }).index("by_key", ["key"]).index("by_fetchedAt", ["fetchedAt"]),

  lists: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    visibility: v.union(v.literal("private"), v.literal("link")),
    // What people with the link can do: "view" (the default) or "edit" (add and remove shows).
    access: v.optional(v.union(v.literal("view"), v.literal("edit"))),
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
    .index("by_list_show", ["listId", "showId"])
    .index("by_show", ["showId"]) // moves everyone's place when a show's seasons are renumbered
    .index("by_show_rating", ["showId", "rating"]), // cueRating reads rated entries only

  // A user's public Wrapped link (/w/<token>). Deleting the row turns the link off.
  wrappedLinks: defineTable({
    userId: v.id("users"),
    token: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_token", ["token"]),

  // One-time hand-over of an anonymous account's lists to the account its owner signs up or in with.
  transfers: defineTable({
    token: v.string(),
    fromUserId: v.id("users"),
    expiresAt: v.number(),
  })
    .index("by_token", ["token"])
    .index("by_expiresAt", ["expiresAt"]),

  // One device's Web Push subscription (the browser's endpoint and keys), for release and new-episode alerts.
  pushSubs: defineTable({
    userId: v.id("users"),
    endpoint: v.string(),
    p256dh: v.string(),
    auth: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_endpoint", ["endpoint"]),

  // A follow (a member of a shared list) holds the token it was made with, so resetting the link revokes it.
  follows: defineTable({
    listId: v.id("lists"),
    userId: v.id("users"),
    token: v.string(),
  })
    .index("by_list", ["listId"])
    .index("by_user", ["userId"]),
});

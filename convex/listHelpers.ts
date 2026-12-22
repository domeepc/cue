import { ConvexError } from "convex/values";
import { formatDate, lastAired, unaired } from "../src/lib/format";
import type { Doc, Id } from "./_generated/dataModel";
import { type MutationCtx, type QueryCtx } from "./_generated/server";
import { cleanName, makeToken, MAX_ENTRIES, PER_LIST } from "./lib";

export const MAX_LISTS = 50;

const PROGRESS_KEYS = ["status", "season", "episode", "rating"] as const;
type Progress = Pick<Doc<"entries">, (typeof PROGRESS_KEYS)[number]>;
const NOT_STARTED: Progress = { status: "want", season: 1, episode: 0 };

/**
 * Watch progress belongs to a person and a show, not to a list: every list that has the show shows the same
 * status, place and rating. These are the user's own entries for one show, across all their lists.
 */
export async function ownEntriesForShow(ctx: QueryCtx, userId: Id<"users">, showId: Id<"shows">) {
  const lists = await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(MAX_LISTS * 2); // merged accounts can exceed MAX_LISTS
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
export function withSharedProgress<T extends Doc<"entries">>(rows: T[], best: Map<Id<"shows">, Doc<"entries">>): T[] {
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
  return progressFrom(furthest(await ownEntriesForShow(ctx, userId, showId)));
}

/** The progress to copy from an entry; not started when there is none. */
export const progressFrom = (e: Doc<"entries"> | undefined): Progress =>
  e ? { status: e.status, season: e.season, episode: e.episode, rating: e.rating } : NOT_STARTED;

// The date where it's latest (UTC+14), so nobody is refused an episode that's out where they are.
const latestToday = () => new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10);

/** Throws when a place counts an episode that isn't out yet as watched. */
export function requireAired(show: Doc<"shows"> | null, place: { season: number; episode: number }) {
  const next = show && unaired(place, show, latestToday());
  if (next) throw new ConvexError(`Season ${next.season}, episode ${next.episode} isn't out until ${formatDate(next.airDate)}.`);
}

async function endPlace(ctx: MutationCtx, showId: Id<"shows">, status: Progress["status"] | undefined) {
  if (status === "want") return { season: 1, episode: 0 };
  if (status !== "finished") return {};
  const show = await ctx.db.get(showId);
  if (!show?.seasons?.length) return {};
  requireAired(show, { season: 1, episode: 1 }); // nothing is out yet
  return lastAired({ ...show, seasons: show.seasons }, latestToday());
}

/** Writes progress to every one of the user's entries for the show, so marking it once is enough. */
export async function setProgress(ctx: MutationCtx, userId: Id<"users">, showId: Id<"shows">, patch: Partial<Progress>) {
  // Finishing a series means every episode is watched: move to the last one that's out.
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

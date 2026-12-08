import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

/** 16 random bytes → 22 url-safe characters (128 bits), unguessable. */
export function makeToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function cleanName(name: string): string {
  const n = name.trim().replace(/\s+/g, " ");
  if (n.length < 1 || n.length > 60) throw new ConvexError("List names must be 1–60 characters.");
  return n;
}

export async function requireUser(ctx: QueryCtx): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError("Sign in to do that.");
  return userId;
}

/** Loads a list and throws the same error whether it is missing or someone else's, so ids can't be probed. */
export async function requireOwnList(ctx: QueryCtx, listId: Id<"lists">) {
  const userId = await requireUser(ctx);
  const list = await ctx.db.get(listId);
  if (!list || list.ownerId !== userId) throw new ConvexError("This list was deleted or isn't yours. Reload and pick another list.");
  return { userId, list };
}

export const MAX_ENTRIES = 500; // shows per list, so deleting an account can always remove everything
export const PER_LIST = 1000; // read limit per list: twice the cap, since merging two lists at sign-in can reach it
export const MAX_MEMBERS = 50; // shortcut: watch states are shown for the owner and the first 50 people who joined

export const isToken = (t: string) => /^[\w-]{16,64}$/.test(t);

/** A follow is live while the list is still shared by link and the follow holds the current token. */
export const isLiveFollow = (f: Doc<"follows">, list: Doc<"lists"> | null) =>
  !!list && list.visibility === "link" && list.shareToken === f.token;

/** The people in a shared list: whoever joined through the current link. */
export async function liveFollows(ctx: QueryCtx, list: Doc<"lists">) {
  const follows = await ctx.db.query("follows").withIndex("by_list", (q) => q.eq("listId", list._id)).take(MAX_MEMBERS * 2);
  return follows.filter((f) => f.token === list.shareToken).slice(0, MAX_MEMBERS);
}

export async function requireShow(ctx: QueryCtx, showId: Id<"shows">) {
  const show = await ctx.db.get(showId);
  if (!show) throw new ConvexError("This show is no longer available. Reload and try again.");
  return show;
}

// The Discover grid needs card fields only; every country's services would add ~40 KB per show.
export const lean = ({ regions: _r, providers: _p, ...show }: Doc<"shows">): Doc<"shows"> => show;

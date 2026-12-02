import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Id } from "./_generated/dataModel";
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

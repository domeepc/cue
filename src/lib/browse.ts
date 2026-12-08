import type { FunctionArgs, FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";

type Args = FunctionArgs<typeof api.tmdb.browse>;
type Shows = FunctionReturnType<typeof api.tmdb.browse>;

const TTL = 60_000;
const calls = new Map<string, Promise<Shows>>();

/** Runs `browse` once per distinct request for a minute, so the search box and the Discover grid share one call. */
export function sharedBrowse(browse: (args: Args) => Promise<Shows>, args: Args): Promise<Shows> {
  const key = JSON.stringify(args); // drops undefined keys, so { query } and { query, filters: undefined } match
  const hit = calls.get(key);
  if (hit) return hit;
  const call = browse(args);
  calls.set(key, call);
  setTimeout(() => calls.delete(key), TTL);
  call.catch(() => calls.delete(key));
  return call;
}

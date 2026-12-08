import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("prune browse cache", { hours: 24 }, internal.tmdb.pruneBrowseCache, {});
crons.interval("prune transfers", { hours: 24 }, internal.users.pruneTransfers, {});
export default crons;

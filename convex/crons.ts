import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("prune browse cache", { hours: 24 }, internal.tmdb.pruneBrowseCache, {});
export default crons;

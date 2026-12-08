import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("prune browse cache", { hours: 24 }, internal.tmdb.pruneBrowseCache, {});
crons.interval("prune transfers", { hours: 24 }, internal.users.pruneTransfers, {});
// 08:00 UTC: morning in Europe, so "out today" arrives the day it's out.
crons.cron("push notifications", "0 8 * * *", internal.notify.daily, {});
export default crons;

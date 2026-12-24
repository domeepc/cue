/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Doc } from "../convex/_generated/dataModel";
import { notice } from "../convex/notify";
import schema from "../convex/schema";

const today = "2026-12-08";
const tv = { type: "tv", title: "Overclock", seasons: [10, 8], latestSeason: { n: 2, airDate: "2026-01-01" } } as Doc<"shows">;
const at = (status: Doc<"entries">["status"], season = 1, episode = 0) => ({ status, season, episode });

test("notice picks release, then season premiere, then a new episode with where to resume", () => {
  expect(notice({ ...tv, type: "movie", releaseDate: today }, at("want"), undefined, today)).toBe("Out today.");
  expect(notice({ ...tv, type: "movie", releaseDate: today }, at("finished"), undefined, today)).toBeNull();
  expect(notice({ ...tv, releaseDate: today }, at("want"), undefined, today)).toBe("Premieres today.");
  expect(notice({ ...tv, latestSeason: { n: 2, airDate: today } }, at("finished"), undefined, today)).toBe("Season 2 starts today.");
  expect(notice({ ...tv, latestSeason: { n: 2, airDate: today } }, at("dropped"), undefined, today)).toBeNull();

  const eps = [{ n: 4, name: "", overview: "", airDate: today }];
  expect(notice(tv, at("watching", 1, 3), eps, today)).toBe("New episode S2E4 is out. Continue where you left off: S1E4.");
  expect(notice(tv, at("watching", 2, 3), eps, today)).toBe("New episode S2E4 is out."); // caught up: it is the next one
  expect(notice(tv, at("want"), eps, today)).toBeNull();
  expect(notice(tv, at("watching", 1, 3), [{ ...eps[0], airDate: "2026-12-01" }], today)).toBeNull();
});

test("subscriptions: only real push services, one per device, removed with the account, and due finds them", async () => {
  const t = convexTest(schema, import.meta.glob("../convex/**/*.*s"));
  const ana = await t.run((ctx) => ctx.db.insert("users", { name: "Ana" }));
  const show = await t.run((ctx) =>
    ctx.db.insert("shows", { tmdbId: 1, type: "movie", title: "Dune", overview: "", rating: 8, voteCount: 5, releaseDate: today }),
  );
  const asAna = t.withIdentity({ subject: `${ana}|s1` });
  const sub = { endpoint: "https://web.push.apple.com/abc", p256dh: "k", auth: "a" };

  await expect(t.mutation(api.notify.subscribe, sub)).rejects.toThrow(/Sign in/);
  await expect(asAna.mutation(api.notify.subscribe, { ...sub, endpoint: "https://169.254.169.254/x" })).rejects.toThrow(/isn't supported/);
  await expect(asAna.mutation(api.notify.subscribe, { ...sub, endpoint: "https://permanently-removed.invalid/fcm/send/x" })).rejects.toThrow(/isn't supported/);
  await expect(asAna.mutation(api.notify.subscribe, { ...sub, endpoint: "https://jmt17.google.com.evil.test/x" })).rejects.toThrow(/isn't supported/);
  for (const endpoint of ["https://jmt17.google.com/fcm/send/x", "https://push.helium.computer/x"]) {
    await asAna.mutation(api.notify.subscribe, { ...sub, endpoint });
    await asAna.mutation(api.notify.unsubscribe, { endpoint });
  }
  await asAna.mutation(api.notify.subscribe, sub);
  await asAna.mutation(api.notify.subscribe, sub);
  await asAna.mutation(api.lists.add, { showId: show });

  expect(await t.query(internal.notify.subscribers, {})).toEqual([ana]);
  const due = await t.query(internal.notify.due, { userId: ana, today });
  expect(due.map((d) => [d.endpoint, JSON.parse(d.payload).body])).toEqual([[sub.endpoint, "Out today."]]);

  await asAna.mutation(api.users.deleteAccount, {});
  expect(await t.run((ctx) => ctx.db.query("pushSubs").collect())).toEqual([]);
});

test("the daily job refreshes shows in runs, and hands every show past the first run to the next", async () => {
  vi.useFakeTimers();
  try {
    const t = convexTest(schema, import.meta.glob("../convex/**/*.*s"));
    await t.run(async (ctx) => {
      const ownerId = await ctx.db.insert("users", { name: "Ana" });
      await ctx.db.insert("pushSubs", { userId: ownerId, endpoint: "https://web.push.apple.com/abc", p256dh: "k", auth: "a" });
      const listId = await ctx.db.insert("lists", { ownerId, name: "L", visibility: "private", shareToken: "t", showProgress: true, showRatings: true, includeDropped: false });
      for (let i = 0; i < 203; i++) {
        // Fresh details, so nothing is fetched.
        const showId = await ctx.db.insert("shows", { tmdbId: i, type: "movie", title: `M${i}`, overview: "", rating: 0, voteCount: 0, credits: { makers: [] }, providersFetchedAt: Date.now() });
        await ctx.db.insert("extras", { showId, cast: [], similar: [] });
        await ctx.db.insert("entries", { listId, showId, status: "want", season: 1, episode: 0, updatedAt: 0 });
      }
    });
    await t.action(internal.notify.daily, {});
    const jobs = () => t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
    expect((await jobs()).map((j) => j.args[0].rest.length)).toEqual([3]);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect((await jobs()).map((j) => j.state.kind)).toEqual(["success"]); // the second run is the last
  } finally {
    vi.useRealTimers();
  }
});

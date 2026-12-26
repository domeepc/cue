/// <reference types="vite/client" />
import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { MAX_ENTRIES } from "../convex/lib";
import { MAX_LISTS } from "../convex/listHelpers";
import schema from "../convex/schema";
import { placeOf } from "../src/lib/format";

const modules = import.meta.glob("../convex/**/*.*s");

async function setup() {
  const t = convexTest(schema, modules);
  const [ana, ivo] = await t.run(async (ctx) => [
    await ctx.db.insert("users", { name: "Ana", email: "ana@example.com" }),
    await ctx.db.insert("users", { name: "Ivo", email: "ivo@example.com" }),
  ]);
  const show = await t.run((ctx) =>
    ctx.db.insert("shows", { tmdbId: 1, type: "tv", title: "Overclock", overview: "", rating: 8.9, voteCount: 5, seasons: [10, 8] }),
  );
  const asAna = t.withIdentity({ subject: `${ana}|s1` });
  const asIvo = t.withIdentity({ subject: `${ivo}|s2` });
  return { t, ana, ivo, show, asAna, asIvo };
}

test("adding a show creates a Watchlist and is idempotent", async () => {
  const { asAna, show } = await setup();
  const e1 = await asAna.mutation(api.lists.add, { showId: show });
  const e2 = await asAna.mutation(api.lists.add, { showId: show });
  expect(e1).toBe(e2);
  const lists = await asAna.query(api.lists.mine, {});
  expect(lists?.map((l) => [l.name, l.visibility])).toEqual([["Watchlist", "private"]]);
  expect(await asAna.query(api.lists.myEntries, {})).toHaveLength(1);
});

test("signed-out users and other users cannot touch a list", async () => {
  const { t, asAna, asIvo, show } = await setup();
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  const [list] = (await asAna.query(api.lists.mine, {}))!;

  await expect(t.mutation(api.lists.add, { showId: show })).rejects.toThrow(/Sign in/);
  await expect(asIvo.query(api.lists.entries, { listId: list._id })).rejects.toThrow(/isn't yours/);
  await expect(asIvo.mutation(api.lists.rename, { listId: list._id, name: "mine now" })).rejects.toThrow(/isn't yours/);
  await expect(asIvo.mutation(api.lists.update, { entryId, status: "dropped" })).rejects.toThrow(/isn't yours/);
  await expect(asIvo.mutation(api.lists.removeEntry, { entryId })).rejects.toThrow(/isn't yours/);
  await expect(asIvo.mutation(api.lists.setSharing, { listId: list._id, visibility: "link" })).rejects.toThrow(/isn't yours/);
  await expect(asIvo.mutation(api.lists.add, { showId: show, listId: list._id })).rejects.toThrow(/isn't yours/);
  expect(await asIvo.query(api.lists.myEntries, {})).toEqual([]);
});

test("undo puts a removed show back with its progress, and only on your own lists", async () => {
  const { asAna, asIvo, show } = await setup();
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId, season: 2, episode: 3, rating: 9 });
  const removed = await asAna.mutation(api.lists.removeShow, { showId: show });
  expect(await asAna.query(api.lists.myEntries, {})).toEqual([]);

  await expect(asIvo.mutation(api.lists.restore, { entries: removed })).rejects.toThrow(/isn't yours/);
  await asAna.mutation(api.lists.restore, { entries: removed });
  await asAna.mutation(api.lists.restore, { entries: removed }); // a second Undo adds nothing
  const back = await asAna.query(api.lists.myEntries, {});
  expect(back.map((e) => [e.status, e.season, e.episode, e.rating])).toEqual([["watching", 2, 3, 9]]);
});

test("inputs are validated", async () => {
  const { asAna, show } = await setup();
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  await expect(asAna.mutation(api.lists.create, { name: "   " })).rejects.toThrow(/1–60/);
  await expect(asAna.mutation(api.lists.create, { name: "x".repeat(61) })).rejects.toThrow(/1–60/);
  await expect(asAna.mutation(api.lists.update, { entryId, rating: 11 })).rejects.toThrow(/Rating/);
  await expect(asAna.mutation(api.lists.update, { entryId, episode: 1.5 })).rejects.toThrow(/Episode/);
});

test("shared view respects visibility and privacy switches and leaks no ids", async () => {
  const { t, asAna, asIvo, show } = await setup();
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId, status: "watching", season: 2, episode: 4, rating: 9 });
  const [list] = (await asAna.query(api.lists.mine, {}))!;
  const token = list.shareToken;
  expect(token).toMatch(/^[\w-]{22}$/);

  // Private by default.
  expect(await t.query(api.shared.view, { token })).toBeNull();

  await asAna.mutation(api.lists.setSharing, { listId: list._id, visibility: "link", showRatings: false });
  const view = await t.query(api.shared.view, { token });
  expect(view?.owner).toBe("Ana");
  expect(view?.entries[0]).toMatchObject({ status: "watching", season: 2, episode: 4 });
  expect(view?.entries[0]).not.toHaveProperty("myRating");
  const json = JSON.stringify(view);
  for (const secret of [list._id, list.ownerId, entryId, "ana@example.com"]) expect(json).not.toContain(secret);

  await asAna.mutation(api.lists.setSharing, { listId: list._id, showProgress: false });
  expect((await t.query(api.shared.view, { token }))?.entries[0]).not.toHaveProperty("season");

  await asAna.mutation(api.lists.update, { entryId, status: "dropped" });
  expect((await asIvo.query(api.shared.view, { token }))?.entries).toEqual([]);
});

test("resetting the link revokes the old token and follows", async () => {
  const { asAna, asIvo, show } = await setup();
  await asAna.mutation(api.lists.add, { showId: show });
  const [list] = (await asAna.query(api.lists.mine, {}))!;
  await asAna.mutation(api.lists.setSharing, { listId: list._id, visibility: "link" });

  await asIvo.mutation(api.shared.follow, { token: list.shareToken });
  expect((await asIvo.query(api.shared.followed, {})).map((f) => f.name)).toEqual(["Watchlist"]);
  expect((await asAna.query(api.lists.mine, {}))![0].followers).toBe(1);

  await asAna.mutation(api.lists.resetLink, { listId: list._id });
  expect(await asIvo.query(api.shared.view, { token: list.shareToken })).toBeNull();
  expect(await asIvo.query(api.shared.followed, {})).toEqual([]);
  await expect(asIvo.mutation(api.shared.saveCopy, { token: list.shareToken })).rejects.toThrow(/no longer works/);
});

test("save a copy creates the viewer's own list", async () => {
  const { t, asAna, asIvo, show } = await setup();
  await asAna.mutation(api.lists.add, { showId: show });
  const [list] = (await asAna.query(api.lists.mine, {}))!;
  await asAna.mutation(api.lists.setSharing, { listId: list._id, visibility: "link" });
  await asIvo.mutation(api.shared.saveCopy, { token: list.shareToken });
  const ivoLists = await asIvo.query(api.lists.mine, {});
  expect(ivoLists?.map((l) => l.name)).toEqual(["Watchlist (copy)"]);
  const [copied] = await asIvo.query(api.lists.myEntries, {});
  await asIvo.mutation(api.lists.update, { entryId: copied._id, season: 2, episode: 3, rating: 7 });
  await asIvo.mutation(api.shared.saveCopy, { token: list.shareToken }); // a copy starts where you already are
  const rows = await t.run((ctx) => ctx.db.query("entries").withIndex("by_show", (q) => q.eq("showId", show)).collect());
  expect(rows.at(-1)).toMatchObject({ status: "watching", season: 2, episode: 3, rating: 7 });

  // A dropped show the owner hides isn't in the card's count either.
  const [entry] = await asAna.query(api.lists.myEntries, {});
  await asAna.mutation(api.lists.update, { entryId: entry._id, status: "dropped" });
  expect((await asAna.query(api.shared.hub, {}))!.byYou[0].count).toBe(0);
  await asAna.mutation(api.lists.setSharing, { listId: list._id, includeDropped: true });
  expect((await asAna.query(api.shared.hub, {}))!.byYou[0].count).toBe(1);
});

test("reviews are anonymous, one per user, and keep love/hate totals in step", async () => {
  const { t, asAna, asIvo, show } = await setup();
  await expect(t.mutation(api.reviews.save, { showId: show, verdict: "love", text: "Great" })).rejects.toThrow(/Sign in/);
  await expect(asAna.mutation(api.reviews.save, { showId: show, verdict: "love", text: " a " })).rejects.toThrow(/3–500/);

  await asAna.mutation(api.reviews.save, { showId: show, verdict: "love", text: "Best finale in years." });
  await asIvo.mutation(api.reviews.save, { showId: show, verdict: "love", text: "Couldn't stop watching." });
  await asAna.mutation(api.reviews.save, { showId: show, verdict: "hate", text: "Rewatched it. The ending is lazy." }); // edit, not a second review

  const asSeenByIvo = (await asIvo.query(api.reviews.forShow, { showId: show }))!;
  expect([asSeenByIvo.loves, asSeenByIvo.hates, asSeenByIvo.items.length]).toEqual([1, 1, 2]);
  expect(asSeenByIvo.mine?.text).toBe("Couldn't stop watching.");
  expect(JSON.stringify(asSeenByIvo)).not.toMatch(/userId|Ana|ana@/); // nothing identifies the author
  expect((await t.query(api.reviews.forShow, { showId: show }))!.items.every((r) => !r.mine)).toBe(true);

  await asAna.mutation(api.reviews.remove, { showId: show });
  const after = (await t.query(api.reviews.forShow, { showId: show }))!;
  expect([after.loves, after.hates, after.items.length]).toEqual([1, 0, 1]);
});

test("an anonymous account's lists move to the real account on sign-up, merging same-name lists", async () => {
  const { t, ana, show, asAna } = await setup();
  const anon = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
  const asAnon = t.withIdentity({ subject: `${anon}|s3` });
  const other = await t.run((ctx) =>
    ctx.db.insert("shows", { tmdbId: 2, type: "movie", title: "Second", overview: "", rating: 7, voteCount: 50 }),
  );

  await asAnon.mutation(api.lists.add, { showId: show }); // anonymous "Watchlist"
  await asAnon.mutation(api.lists.add, { showId: other });
  await asAnon.mutation(api.lists.create, { name: "Weekend" });
  await asAna.mutation(api.lists.add, { showId: show }); // Ana's own "Watchlist" already has the first show
  await expect(asAnon.mutation(api.reviews.save, { showId: show, verdict: "love", text: "Nice one" })).rejects.toThrow(/free account/);
  expect(await asAnon.query(api.stats.wrapped, {})).toBeNull(); // Wrapped is for real accounts
  await expect(asAnon.mutation(api.stats.share, {})).rejects.toThrow(/free account/);

  const token = (await asAnon.mutation(api.users.startTransfer, {}))!;
  expect(await asAna.mutation(api.users.startTransfer, {})).toBeNull(); // real accounts can't be handed over
  await asAna.mutation(api.users.claimTransfer, { token });
  await asAna.mutation(api.users.claimTransfer, { token }); // second use is a no-op

  const lists = (await asAna.query(api.lists.mine, {}))!;
  expect(lists.map((l) => l.name).sort()).toEqual(["Watchlist", "Weekend"]);
  expect(await asAna.query(api.lists.myEntries, {})).toHaveLength(2);
  expect(await t.run((ctx) => ctx.db.get(anon))).toBeNull();
  expect(await t.run((ctx) => ctx.db.get(ana))).not.toBeNull();
});

test("finishing a series marks every episode watched, and wrapped counts it once across lists", async () => {
  const { asAna, show } = await setup(); // Overclock: seasons [10, 8]
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  const second = await asAna.mutation(api.lists.create, { name: "Faves" });
  await asAna.mutation(api.lists.add, { showId: show, listId: second });

  await asAna.mutation(api.lists.update, { entryId, status: "finished", rating: 9 });
  const entries = await asAna.query(api.lists.myEntries, {});
  expect(entries.find((e) => e._id === entryId)).toMatchObject({ season: 2, episode: 8 });

  await asAna.mutation(api.lists.update, { entryId, status: "want" });
  expect((await asAna.query(api.lists.myEntries, {})).find((e) => e._id === entryId)).toMatchObject({ season: 1, episode: 0 });
  await asAna.mutation(api.lists.update, { entryId, status: "finished" });

  const w = (await asAna.query(api.stats.wrapped, { region: "HR" }))!;
  expect([w.tracked, w.series, w.finishedSeries, w.episodes, w.minutes, w.avgRating]).toEqual([1, 1, 1, 18, 18 * 42, 9]);
  expect(w.mostBinged).toMatchObject({ title: "Overclock", episodes: 18 });
});

test("a Wrapped link shows the owner's first name and stats to anyone, until it's turned off", async () => {
  const { t, asAna, asIvo, show } = await setup();
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId, status: "finished" });

  const token = await asAna.mutation(api.stats.share, {});
  expect(await asAna.mutation(api.stats.share, {})).toBe(token); // same link when shared again
  expect(await asAna.query(api.stats.myLink, {})).toBe(token);

  const seen = (await t.query(api.stats.shared, { token }))!; // signed out
  expect(seen.name).toBe("Ana");
  expect(seen.stats.episodes).toBe(18);
  expect(JSON.stringify(seen)).not.toMatch(/ana@|"userId"|"_id"/);
  expect(await asIvo.query(api.stats.myLink, {})).toBeNull();

  await asAna.mutation(api.stats.unshare, {});
  expect(await t.query(api.stats.shared, { token })).toBeNull();
  expect(await t.query(api.stats.shared, { token: "../../nope" })).toBeNull();
});

test("undo after Finished or Want puts your place back", async () => {
  const { asAna, show } = await setup();
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId, season: 2, episode: 3 });
  const [entry] = await asAna.query(api.lists.myEntries, {});
  for (const status of ["finished", "want"] as const) {
    await asAna.mutation(api.lists.update, { entryId, status });
    await asAna.mutation(api.lists.update, placeOf(entry));
    expect((await asAna.query(api.lists.myEntries, {}))[0]).toMatchObject({ status: "watching", season: 2, episode: 3 });
  }
});

test("progress belongs to the person: one change updates the show on all their lists", async () => {
  const { asAna, show } = await setup();
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId, status: "watching", season: 2, episode: 3, rating: 8 });

  // A new list starts where Ana already is with the show.
  const faves = await asAna.mutation(api.lists.create, { name: "Faves" });
  const second = await asAna.mutation(api.lists.add, { showId: show, listId: faves });
  const byId = async () => new Map((await asAna.query(api.lists.myEntries, {})).map((e) => [e._id, e]));
  expect((await byId()).get(second)).toMatchObject({ status: "watching", season: 2, episode: 3, rating: 8 });

  await asAna.mutation(api.lists.update, { entryId: second, status: "finished", rating: null });
  const after = await byId();
  for (const id of [entryId, second]) {
    expect(after.get(id)).toMatchObject({ status: "finished", season: 2, episode: 8 });
    expect(after.get(id)?.rating).toBeUndefined();
  }
});

test("a view-only link can't be edited; an edit link lets friends add and remove shows", async () => {
  const { t, asAna, asIvo, show } = await setup();
  const other = await t.run((ctx) => ctx.db.insert("shows", { tmdbId: 2, type: "movie", title: "Second", overview: "", rating: 7, voteCount: 50 }));
  const own = await asAna.mutation(api.lists.add, { showId: other });
  await asAna.mutation(api.lists.update, { entryId: own, status: "finished" }); // Ana saw "Second" already
  const movieNight = await asAna.mutation(api.lists.create, { name: "Movie night" });
  await asAna.mutation(api.lists.add, { showId: show, listId: movieNight });
  await asAna.mutation(api.lists.setSharing, { listId: movieNight, visibility: "link" });
  const token = (await asAna.query(api.lists.mine, {}))!.find((l) => l._id === movieNight)!.shareToken;

  expect((await asIvo.query(api.shared.view, { token }))?.canEdit).toBe(false);
  await expect(asIvo.mutation(api.shared.addShow, { token, showId: other })).rejects.toThrow(/Only the owner/);
  await expect(asIvo.mutation(api.shared.removeShow, { token, showId: show })).rejects.toThrow(/Only the owner/);
  await expect(t.mutation(api.shared.addShow, { token, showId: other })).rejects.toThrow(/Sign in/);

  await asAna.mutation(api.lists.setSharing, { listId: movieNight, access: "edit" });
  expect((await asIvo.query(api.shared.view, { token }))?.canEdit).toBe(true);
  await asIvo.mutation(api.shared.addShow, { token, showId: other });
  await asIvo.mutation(api.shared.removeShow, { token, showId: show });

  // Editing joins the list, and a show Ana has seen arrives already watched by her.
  expect((await asIvo.query(api.shared.followed, {})).map((f) => [f.name, f.access])).toEqual([["Movie night", "edit"]]);
  expect((await asIvo.query(api.shared.editable, { showId: other })).map((l) => [l.name, l.has])).toEqual([["Movie night", true]]);
  const view = (await asIvo.query(api.shared.view, { token }))!;
  expect(view.entries.map((e) => [e.show.title, e.status])).toEqual([["Second", "finished"]]);
  expect(await asIvo.query(api.lists.myEntries, {})).toEqual([]); // nothing was added to Ivo's own lists

  await asAna.mutation(api.lists.setSharing, { listId: movieNight, access: "view" });
  await expect(asIvo.mutation(api.shared.addShow, { token, showId: show })).rejects.toThrow(/Only the owner/);
  expect(await asIvo.query(api.shared.editable, { showId: other })).toEqual([]);
});

test("everyone in a shared list sees who has watched each show, from their own global progress", async () => {
  const { t, asAna, asIvo, show } = await setup();
  const anaEntry = await asAna.mutation(api.lists.add, { showId: show });
  const [list] = (await asAna.query(api.lists.mine, {}))!;
  await asAna.mutation(api.lists.setSharing, { listId: list._id, visibility: "link" });
  const token = list.shareToken;

  // Ivo already finished it on a list of his own: he doesn't mark it again.
  const ivoEntry = await asIvo.mutation(api.lists.add, { showId: show });
  await asIvo.mutation(api.lists.update, { entryId: ivoEntry, status: "finished" });
  await asIvo.mutation(api.shared.follow, { token });
  let view = (await t.query(api.shared.view, { token }))!;
  expect(view.members.map((m) => [m.name, m.owner])).toEqual([["Ana", true], ["Ivo", false]]);
  expect(view.entries[0].watchers).toEqual([{ name: "Ivo", owner: false, you: false, state: "finished" }]);

  // A third person marks it from the shared list without tracking it anywhere: it goes on their Watchlist.
  const mia = await t.run((ctx) => ctx.db.insert("users", { name: "Mia" }));
  const asMia = t.withIdentity({ subject: `${mia}|s4` });
  await asMia.mutation(api.shared.setWatched, { token, showId: show, watched: true });
  expect((await asMia.query(api.lists.mine, {}))!.map((l) => l.name)).toEqual(["Watchlist"]);
  expect(await asMia.query(api.lists.myEntries, {})).toHaveLength(1);
  expect((await asMia.query(api.lists.myEntries, {}))[0]).toMatchObject({ status: "finished", season: 2, episode: 8 });

  await asAna.mutation(api.lists.update, { entryId: anaEntry, status: "watching", season: 1, episode: 4 });
  view = (await asMia.query(api.shared.view, { token }))!;
  expect(view.entries[0].watchers.map((w) => [w.name, w.state, w.you])).toEqual([
    ["Ana", "watching", false],
    ["Ivo", "finished", false],
    ["Mia", "finished", true],
  ]);
  expect(view.entries[0].yours).toBe("finished");
  const json = JSON.stringify(view);
  for (const secret of [list._id, list.ownerId, anaEntry, ivoEntry, mia, "ana@example.com", "ivo@example.com"]) expect(json).not.toContain(secret);

  await asMia.mutation(api.shared.setWatched, { token, showId: show, watched: false });
  expect((await asMia.query(api.shared.view, { token }))!.entries[0].yours).toBe("want");
  await expect(asMia.mutation(api.shared.setWatched, { token: "x".repeat(22), showId: show, watched: true })).rejects.toThrow(/no longer works/);
});

test("wrapped counts shows in progress, the newest first, and how many genres", async () => {
  const { t, asAna, show } = await setup();
  const film = await t.run((ctx) =>
    ctx.db.insert("shows", { tmdbId: 3, type: "movie", title: "Later", overview: "", rating: 7, voteCount: 50, genres: [27, 35] }),
  );
  const a = await asAna.mutation(api.lists.add, { showId: show });
  const b = await asAna.mutation(api.lists.add, { showId: film });
  await asAna.mutation(api.lists.update, { entryId: a, status: "watching", season: 1, episode: 2 });
  await asAna.mutation(api.lists.update, { entryId: b, status: "watching" });
  await t.run((ctx) => ctx.db.patch(b, { updatedAt: Date.now() + 1000 })); // the film is the newer change
  const w = (await asAna.query(api.stats.wrapped, {}))!;
  expect([w.watching, w.genreCount]).toEqual([2, 2]);
  expect(w.watchingNow.map((s) => s.title)).toEqual(["Later", "Overclock"]);
});

test("the Shared page splits lists by who shared them and shows what the others watched", async () => {
  const { t, asAna, asIvo, show } = await setup();
  await asAna.mutation(api.lists.add, { showId: show });
  const [list] = (await asAna.query(api.lists.mine, {}))!;
  await asAna.mutation(api.lists.setSharing, { listId: list._id, visibility: "link" });
  await asIvo.mutation(api.shared.follow, { token: list.shareToken });
  const ivoEntry = await asIvo.mutation(api.lists.add, { showId: show });
  await asIvo.mutation(api.lists.update, { entryId: ivoEntry, status: "watching", season: 1, episode: 3 });

  const ana = (await asAna.query(api.shared.hub, {}))!;
  expect(ana.byYou.map((c) => [c.name, c.members.length])).toEqual([["Watchlist", 2]]);
  expect(ana.withYou).toEqual([]);
  expect(ana.feed.map((f) => [f.who, f.title, f.season, f.episode])).toEqual([["Ivo", "Overclock", 1, 3]]);
  expect(ana.feed[0]).not.toHaveProperty("uid");

  const ivo = (await asIvo.query(api.shared.hub, {}))!;
  expect(ivo.withYou.map((c) => [c.name, c.owner])).toEqual([["Watchlist", "Ana"]]);
  expect(ivo.feed).toEqual([]); // Ana hasn't started it; your own progress isn't news

  await asAna.mutation(api.lists.setSharing, { listId: list._id, showProgress: false });
  expect((await asAna.query(api.shared.hub, {}))!.feed[0]).not.toHaveProperty("episode");
  expect(await t.query(api.shared.hub, {})).toBeNull();
});

test("switching a show to an episode group keeps everyone on the same episode", async () => {
  const { t, asAna, show } = await setup();
  await t.run((ctx) => ctx.db.patch(show, { seasons: [15, 16, 10] }));
  const entry = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId: entry, status: "watching", season: 2, episode: 3 }); // episode 18
  const details = { id: show, overview: "", rating: 8.9, voteCount: 5, credits: { makers: [] }, regions: {} };
  await t.mutation(internal.tmdb.storeDetails, { ...details, seasons: [9, 6, 8, 8, 10], episodeGroup: "parts" });
  expect(await t.run((ctx) => ctx.db.get(entry))).toMatchObject({ season: 3, episode: 3 });
  // A later refresh with the same group (new episodes aired) leaves the place alone.
  await t.mutation(internal.tmdb.storeDetails, { ...details, seasons: [9, 6, 8, 8, 12], episodeGroup: "parts" });
  expect(await t.run((ctx) => ctx.db.get(entry))).toMatchObject({ season: 3, episode: 3 });
});

test("lists that disagree about a show all show the progress furthest along", async () => {
  const { t, asAna, show } = await setup();
  const a = await asAna.mutation(api.lists.add, { showId: show });
  const other = await asAna.mutation(api.lists.create, { name: "Weekend" });
  const b = await asAna.mutation(api.lists.add, { showId: show, listId: other });
  // Rows as old data left them: finished on one list, a newer "want" on the other.
  await t.run(async (ctx) => {
    await ctx.db.patch(a, { status: "finished", season: 2, episode: 8, updatedAt: 1 });
    await ctx.db.patch(b, { status: "want", season: 1, episode: 0, updatedAt: 2 });
  });
  const mine = await asAna.query(api.lists.myEntries, {});
  expect(mine.map((e) => e.status)).toEqual(["finished", "finished"]);
  expect(mine.find((e) => e._id === b)).toMatchObject({ status: "finished", season: 2, episode: 8 });
});

test("un-ticking a show takes it off all of your lists, and only yours", async () => {
  const { asAna, asIvo, show } = await setup();
  await asAna.mutation(api.lists.add, { showId: show });
  const other = await asAna.mutation(api.lists.create, { name: "Weekend" });
  await asAna.mutation(api.lists.add, { showId: show, listId: other });
  await asIvo.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.removeShow, { showId: show });
  expect(await asAna.query(api.lists.myEntries, {})).toEqual([]);
  expect(await asIvo.query(api.lists.myEntries, {})).toHaveLength(1);
});

test("the Cue rating averages one rating per person, and stays hidden until three people rated", async () => {
  const { t, show, asAna, asIvo } = await setup();
  const mia = await t.run((ctx) => ctx.db.insert("users", { name: "Mia", email: "mia@example.com" }));
  const asMia = t.withIdentity({ subject: `${mia}|s3` });

  const a = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId: a, rating: 9 });
  // Ana's second list holds the same rating; it must not count twice.
  const faves = await asAna.mutation(api.lists.create, { name: "Faves" });
  await asAna.mutation(api.lists.add, { showId: show, listId: faves });
  const i = await asIvo.mutation(api.lists.add, { showId: show });
  await asIvo.mutation(api.lists.update, { entryId: i, rating: 6 });
  expect(await asAna.query(api.lists.cueRating, { showId: show })).toBeNull();

  const guest = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
  const asGuest = t.withIdentity({ subject: `${guest}|s4` });
  const g = await asGuest.mutation(api.lists.add, { showId: show });
  await asGuest.mutation(api.lists.update, { entryId: g, rating: 10 });
  expect(await asAna.query(api.lists.cueRating, { showId: show })).toBeNull(); // guests don't count

  const m = await asMia.mutation(api.lists.add, { showId: show });
  await asMia.mutation(api.lists.update, { entryId: m, rating: 7 });
  expect(await asAna.query(api.lists.cueRating, { showId: show })).toEqual({ rating: 7.3, count: 3 });
});

test("jumping to a later season of a show you only wanted to watch switches it to watching", async () => {
  const { asAna, show } = await setup();
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId, season: 1, episode: 0 });
  const status = async () => (await asAna.query(api.lists.myEntries, {})).find((e) => e._id === entryId)?.status;
  expect(await status()).toBe("want"); // still at the very start
  await asAna.mutation(api.lists.update, { entryId, season: 2, episode: 0 });
  expect(await status()).toBe("watching");
  await asAna.mutation(api.lists.update, { entryId, season: 2, episode: 8 });
  expect(await status()).toBe("finished"); // the last episode
  await asAna.mutation(api.lists.update, { entryId, season: 1, episode: 0 });
  expect(await status()).toBe("watching"); // jumped back from finished
});

test("a refresh saves the new score, and reopens a finished show once its next season is out", async () => {
  const { t, asAna, show } = await setup(); // seasons [10, 8]
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId, status: "finished" });
  const refresh = (airDate: string) =>
    t.mutation(internal.tmdb.storeDetails, {
      id: show, overview: "", rating: 7.2, voteCount: 900, posterPath: "/new.jpg", credits: { makers: [] }, regions: {}, seasons: [10, 8, 6], latestSeason: { n: 3, airDate },
    });
  await refresh("2999-01-01");
  expect(await t.run((ctx) => ctx.db.get(entryId))).toMatchObject({ status: "finished" }); // announced, not out
  await refresh("2020-01-01");
  expect(await t.run((ctx) => ctx.db.get(entryId))).toMatchObject({ status: "watching", season: 2, episode: 8 });
  expect(await t.run((ctx) => ctx.db.get(show))).toMatchObject({ rating: 7.2, voteCount: 900, posterPath: "/new.jpg" });
});

test("merging a guest's list at sign-in keeps whichever progress is furthest, and any rating", async () => {
  const { t, show, asAna } = await setup();
  const guest = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
  const asGuest = t.withIdentity({ subject: `${guest}|s3` });
  const own = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId: own, rating: 9 });
  const entryId = await asGuest.mutation(api.lists.add, { showId: show });
  await asGuest.mutation(api.lists.update, { entryId, season: 2, episode: 5 });
  await asAna.mutation(api.users.claimTransfer, { token: (await asGuest.mutation(api.users.startTransfer, {}))! });
  const mine = await asAna.query(api.lists.myEntries, {});
  expect(mine).toHaveLength(1);
  expect(mine[0]).toMatchObject({ status: "watching", season: 2, episode: 5, rating: 9 });
});

test("a data export has the person's lists, ratings and reviews, and no link tokens", async () => {
  const { asAna, asIvo, show } = await setup();
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId, status: "watching", season: 1, episode: 3, rating: 9 });
  await asAna.mutation(api.reviews.save, { showId: show, verdict: "love", text: "Couldn't stop watching." });
  await asIvo.mutation(api.lists.add, { showId: show });

  const data = await asAna.query(api.users.exportData, {});
  expect(data.account).toMatchObject({ name: "Ana", email: "ana@example.com" });
  expect(data.lists).toHaveLength(1);
  expect(data.lists[0].shows).toEqual([expect.objectContaining({ title: "Overclock", status: "watching", episode: 3, rating: 9 })]);
  expect(data.reviews).toEqual([expect.objectContaining({ title: "Overclock", verdict: "love", text: "Couldn't stop watching." })]);
  const json = JSON.stringify(data);
  expect(json).not.toContain("ivo@example.com");
  expect(json).not.toMatch(/token/i);
  await expect(asIvo.query(api.users.exportData, {}).then((d) => d.account.email)).resolves.toBe("ivo@example.com");
});

test("a shared list shows the owner's episode from their real progress, not a stale row on that list", async () => {
  const { t, asAna, asIvo, show } = await setup();
  const a = await asAna.mutation(api.lists.add, { showId: show });
  const other = await asAna.mutation(api.lists.create, { name: "Weekend" });
  const b = await asAna.mutation(api.lists.add, { showId: show, listId: other });
  await t.run(async (ctx) => {
    await ctx.db.patch(a, { status: "watching", season: 2, episode: 5, rating: 9, updatedAt: 2 });
    await ctx.db.patch(b, { status: "watching", season: 1, episode: 2, rating: undefined, updatedAt: 1 });
  });
  await asAna.mutation(api.lists.setSharing, { listId: other, visibility: "link" });
  const token = await t.run(async (ctx) => (await ctx.db.get(other))!.shareToken);
  const view = (await asIvo.query(api.shared.view, { token }))!;
  expect(view.entries[0]).toMatchObject({ season: 2, episode: 5, myRating: 9 });
});

test("pruneBrowseCache removes only expired rows", async () => {
  const { t } = await setup();
  const [old, fresh] = await t.run(async (ctx) => [
    await ctx.db.insert("browseCache", { key: "old", showIds: [], fetchedAt: Date.now() - 2 * 60 * 60 * 1000 }),
    await ctx.db.insert("browseCache", { key: "fresh", showIds: [], fetchedAt: Date.now() }),
  ]);
  await t.mutation(internal.tmdb.pruneBrowseCache, {});
  expect(await t.run((ctx) => ctx.db.get(old))).toBeNull();
  expect(await t.run((ctx) => ctx.db.get(fresh))).not.toBeNull();
});

test("deleteAccount leaves nothing of the user behind", async () => {
  const { t, ana, ivo, show, asAna, asIvo } = await setup();
  const hers = await asAna.mutation(api.lists.create, { name: "Hers" });
  const entry = await asAna.mutation(api.lists.add, { showId: show });
  await asAna.mutation(api.lists.update, { entryId: entry, rating: 8 });
  await asAna.mutation(api.reviews.save, { showId: show, verdict: "love", text: "Great show" });
  await asAna.mutation(api.stats.share, {});
  // Ana follows Ivo's shared list, and Ivo follows Ana's.
  const ivos = await asIvo.mutation(api.lists.create, { name: "Ivo's" });
  await asIvo.mutation(api.lists.setSharing, { listId: ivos, visibility: "link" });
  const token = (await t.run((ctx) => ctx.db.get(ivos)))!.shareToken;
  await asAna.mutation(api.shared.follow, { token });
  await t.run((ctx) => ctx.db.insert("follows", { listId: hers, userId: ivo, token: "x".repeat(22) }));

  await asAna.mutation(api.users.deleteAccount, {});

  const left = await t.run(async (ctx) => ({
    user: await ctx.db.get(ana),
    lists: await ctx.db.query("lists").withIndex("by_owner", (q) => q.eq("ownerId", ana)).collect(),
    entries: (await ctx.db.query("entries").collect()).length,
    follows: await ctx.db.query("follows").collect(),
    reviews: await ctx.db.query("reviews").collect(),
    links: await ctx.db.query("wrappedLinks").collect(),
    counts: await ctx.db.query("reviewCounts").collect(),
  }));
  expect(left.user).toBeNull();
  expect(left.lists).toEqual([]);
  expect([left.entries, left.follows.length, left.reviews.length, left.links.length]).toEqual([0, 0, 0, 0]);
  expect(left.counts.map((c) => [c.loves, c.hates])).toEqual([[0, 0]]);
});

test("a list holds at most MAX_ENTRIES shows", async () => {
  const { t, asAna, show } = await setup();
  const listId = await asAna.mutation(api.lists.create, { name: "Full" });
  await t.run(async (ctx) => {
    await ctx.db.insert("entries", { listId, showId: show, status: "want", season: 1, episode: 0, updatedAt: 0 });
    for (let i = 2; i <= MAX_ENTRIES; i++) {
      const showId = await ctx.db.insert("shows", { tmdbId: i, type: "movie", title: `Film ${i}`, overview: "", rating: 5, voteCount: 1 });
      await ctx.db.insert("entries", { listId, showId, status: "want", season: 1, episode: 0, updatedAt: 0 });
    }
  });
  const extra = await t.run((ctx) => ctx.db.insert("shows", { tmdbId: 9999, type: "movie", title: "One more", overview: "", rating: 5, voteCount: 1 }));
  await expect(asAna.mutation(api.lists.add, { showId: extra, listId })).rejects.toThrow(`A list can hold up to ${MAX_ENTRIES} shows.`);
  await expect(asAna.mutation(api.lists.add, { showId: show, listId })).resolves.toBeTruthy();
});

test("pruneTransfers removes only expired rows", async () => {
  const { t, ana } = await setup();
  const [old, live] = await t.run(async (ctx) => [
    await ctx.db.insert("transfers", { token: "old", fromUserId: ana, expiresAt: Date.now() - 1000 }),
    await ctx.db.insert("transfers", { token: "live", fromUserId: ana, expiresAt: Date.now() + 60_000 }),
  ]);
  await t.mutation(internal.users.pruneTransfers, {});
  expect(await t.run((ctx) => ctx.db.get(old))).toBeNull();
  expect(await t.run((ctx) => ctx.db.get(live))).not.toBeNull();
});

test("providers are saved only for countries people view, and cleanShowData clears the old ones", async () => {
  const { t, show } = await setup();
  const hr = { items: [{ id: 8, name: "Netflix", kinds: ["Stream"] }] };
  const de = { items: [{ id: 9, name: "Prime", kinds: ["Stream"] }] };
  await t.run(async (ctx) => {
    await ctx.db.patch(show, { regions: { HR: hr }, providersFetchedAt: 1, loves: 2, hates: 1 });
    await ctx.db.insert("providers", { showId: show, region: "ZW", set: hr });
  });
  await t.mutation(internal.migrations.cleanShowData, { cursor: null });
  const saved = async () => (await t.run((ctx) => ctx.db.query("providers").collect())).map((r) => [r.region, r.set]).sort();
  expect(await saved()).toEqual([]);
  const cleaned = await t.run((ctx) => ctx.db.get(show));
  expect([cleaned?.regions, cleaned?.loves, cleaned?.hates]).toEqual([undefined, undefined, undefined]);
  expect(await t.run((ctx) => ctx.db.query("reviewCounts").collect())).toMatchObject([{ showId: show, loves: 2, hates: 1 }]);
  expect(await t.query(api.tmdb.providers, { id: show, region: "HR" })).toBeNull();

  const details = { id: show, overview: "", rating: 8.9, voteCount: 5, credits: { makers: [] } };
  await t.mutation(internal.tmdb.storeDetails, { ...details, regions: { HR: hr, DE: de }, region: "HR" });
  expect(await saved()).toEqual([["HR", hr]]);
  // Later refreshes update the saved countries, whichever one is viewed; one TMDB dropped is fetched but empty.
  await t.mutation(internal.tmdb.storeDetails, { ...details, regions: { DE: de, US: hr }, region: "DE" });
  expect(await saved()).toEqual([["DE", de], ["HR", { items: [] }]]);
  await t.mutation(internal.tmdb.storeDetails, { ...details, regions: { HR: de, DE: hr, US: hr } });
  expect(await saved()).toEqual([["DE", hr], ["HR", de]]);
});

test("viewing a fresh show in a new country fetches that country once", async () => {
  const { t, show } = await setup();
  rateLimiter.register(t);
  const netflix = { flatrate: [{ provider_id: 8, provider_name: "Netflix" }] };
  const fetched = vi.fn(async () => Response.json({ "watch/providers": { results: { HR: netflix, DE: netflix } } }));
  vi.stubEnv("TMDB_READ_TOKEN", "x");
  vi.stubGlobal("fetch", fetched);
  try {
    // JP has no services: its empty row still counts as fetched.
    for (const region of ["HR", "HR", "JP", "JP", "HR"]) await t.action(api.tmdb.refresh, { id: show, region });
    expect(fetched).toHaveBeenCalledTimes(2);
    expect(await t.query(api.tmdb.providers, { id: show, region: "HR" })).toMatchObject({ items: [{ name: "Netflix" }] });
    expect(await t.query(api.tmdb.providers, { id: show, region: "JP" })).toEqual({ items: [] });
    expect(await t.query(api.tmdb.providers, { id: show, region: "DE" })).toBeNull();
    await expect(t.action(api.tmdb.refresh, { id: show, region: "nope" })).rejects.toThrow(/Unknown country/);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

test("review counts live in their own table", async () => {
  const { t, asAna, asIvo, show } = await setup();
  await asAna.mutation(api.reviews.save, { showId: show, verdict: "love", text: "Great stuff." });
  await asIvo.mutation(api.reviews.save, { showId: show, verdict: "hate", text: "Not for me." });
  const legacy = await t.run((ctx) => ctx.db.get(show));
  expect([legacy?.loves, legacy?.hates]).toEqual([undefined, undefined]);
  expect(await t.run((ctx) => ctx.db.query("reviewCounts").collect())).toMatchObject([{ loves: 1, hates: 1 }]);
  expect(await asAna.query(api.reviews.forShow, { showId: show })).toMatchObject({ loves: 1, hates: 1 });
});

test("cueRating ignores entries without a rating", async () => {
  const { t, show } = await setup();
  await t.run(async (ctx) => {
    for (let i = 0; i < 4; i++) {
      const ownerId = await ctx.db.insert("users", { name: `U${i}` });
      const listId = await ctx.db.insert("lists", { ownerId, name: "L", visibility: "private", shareToken: `t${i}`, showProgress: false, showRatings: false, includeDropped: false });
      await ctx.db.insert("entries", { listId, showId: show, status: "want", season: 1, episode: 0, updatedAt: 0, ...(i < 3 ? { rating: 6 } : {}) });
    }
  });
  expect(await t.query(api.lists.cueRating, { showId: show })).toEqual({ rating: 6, count: 3 });
});

test("one account can't use up the TMDB budget for the others", async () => {
  const { t, asAna, asIvo } = await setup();
  rateLimiter.register(t);
  vi.stubEnv("TMDB_READ_TOKEN", "x");
  const fetched = vi.fn(async (_url: URL) => Response.json({ results: Array.from({ length: 20 }, (_, i) => ({ id: i + 1, media_type: "tv", name: `S${i}` })) }));
  vi.stubGlobal("fetch", fetched);
  try {
    await asAna.action(api.tmdb.browse, { mode: "trending", query: "first" });
    expect(fetched).toHaveBeenCalledTimes(1); // the search only, no season checks
    const searches = await Promise.allSettled(Array.from({ length: 80 }, (_, i) => asAna.action(api.tmdb.browse, { mode: "trending", query: `query ${i}` })));
    expect(searches.some((s) => s.status === "rejected")).toBe(true);
    await expect(asIvo.action(api.tmdb.browse, { mode: "trending", query: "ivo" })).resolves.toHaveLength(20);
    await expect(t.action(api.tmdb.browse, { mode: "trending", query: "visitor" })).resolves.toHaveLength(20);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

test("a merged account's lists past MAX_LISTS keep their progress in step too", async () => {
  const { t, ana, show, asAna } = await setup();
  const entryId = await t.run(async (ctx) => {
    let listId;
    for (let i = 0; i <= MAX_LISTS; i++) {
      listId = await ctx.db.insert("lists", { ownerId: ana, name: `L${i}`, visibility: "private", shareToken: `t${i}`, showProgress: true, showRatings: true, includeDropped: false });
    }
    return ctx.db.insert("entries", { listId: listId!, showId: show, status: "want", season: 1, episode: 0, updatedAt: 0 });
  });
  await asAna.mutation(api.lists.update, { entryId, status: "finished" });
  expect(await t.run((ctx) => ctx.db.get(entryId))).toMatchObject({ status: "finished", season: 2, episode: 8 });
});

test("a show's page gets its actors and similar titles, even if its details were fetched before those existed", async () => {
  const { t, show } = await setup();
  rateLimiter.register(t);
  await t.run((ctx) => ctx.db.patch(show, { credits: { makers: [] }, providersFetchedAt: Date.now() }));
  vi.stubEnv("TMDB_READ_TOKEN", "x");
  const fetched = vi.fn(async (_url: URL) =>
    Response.json({
      id: 1,
      name: "Overclock",
      aggregate_credits: {
        cast: [
          { id: 8, name: "Second", order: 1, profile_path: "javascript:x", roles: [] },
          { id: 7, name: "Lead", order: 0, profile_path: "/a.jpg", roles: [{ character: "Hero" }] },
          { id: 9, order: 2 },
        ],
      },
      recommendations: { results: [{ id: 2, media_type: "tv", name: "Alike" }, { id: 3, media_type: "tv", name: "Adult", adult: true }, { id: 4, media_type: "person", name: "X" }] },
    }),
  );
  vi.stubGlobal("fetch", fetched);
  try {
    expect(await t.query(api.tmdb.extras, { id: show })).toBeNull();
    await t.action(api.tmdb.refresh, { id: show });
    await t.action(api.tmdb.refresh, { id: show }); // fresh now: no second request
    expect(fetched).toHaveBeenCalledTimes(1);
    const extras = (await t.query(api.tmdb.extras, { id: show }))!;
    expect(extras.cast).toEqual([{ id: 7, name: "Lead", character: "Hero", photoPath: "/a.jpg" }, { id: 8, name: "Second" }]);
    expect(extras.similar.map((s) => s.title)).toEqual(["Alike"]);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

test("signed-out visits refetch a cached show and its episodes after 30 days, signed-in ones after a day", async () => {
  const { t, asAna, show } = await setup();
  rateLimiter.register(t);
  const fetched = vi.fn(async () => Response.json({ vote_average: 8, episodes: [] }));
  vi.stubEnv("TMDB_READ_TOKEN", "test");
  vi.stubGlobal("fetch", fetched);
  const requests = async (who: Pick<typeof asAna, "action">, ageInDays: number) => {
    const at = Date.now() - ageInDays * 24 * 60 * 60 * 1000;
    await t.run(async (ctx) => {
      await ctx.db.patch(show, { providersFetchedAt: at, seasons: [10, 8] });
      for (const c of await ctx.db.query("seasonCache").collect()) await ctx.db.patch(c._id, { fetchedAt: at });
    });
    fetched.mockClear();
    await who.action(api.tmdb.loadSeason, { id: show, season: 1 });
    await who.action(api.tmdb.refresh, { id: show });
    return fetched.mock.calls.length;
  };
  try {
    expect(await requests(t, 0)).toBe(2); // nothing cached yet
    expect(await requests(t, 2)).toBe(0);
    expect(await requests(asAna, 2)).toBe(2);
    expect(await requests(t, 31)).toBe(2);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

test("dropping an episode group clears it, and episodes fetched under the old numbering aren't kept", async () => {
  const { t, show } = await setup();
  await t.run((ctx) => ctx.db.patch(show, { seasons: [14, 13], episodeGroup: "split" }));
  const eps = (n: number) => Array.from({ length: n }, (_, i) => ({ n: i + 1, name: `E${i + 1}`, overview: "" }));
  await t.mutation(internal.tmdb.storeSeasons, { id: show, episodeGroup: "split", seasons: [{ season: 1, episodes: eps(14) }] });
  await t.mutation(internal.tmdb.storeDetails, { id: show, overview: "", rating: 8, voteCount: 5, credits: { makers: [] }, regions: {}, seasons: [27] });
  expect(await t.run((ctx) => ctx.db.get(show))).not.toHaveProperty("episodeGroup");
  expect(await t.query(api.tmdb.season, { id: show, season: 1 })).toBeNull();
  // A request that started before the switch lands late.
  await t.mutation(internal.tmdb.storeSeasons, { id: show, episodeGroup: "split", seasons: [{ season: 1, episodes: eps(14) }] });
  expect(await t.query(api.tmdb.season, { id: show, season: 1 })).toBeNull();
  await t.mutation(internal.tmdb.storeSeasons, { id: show, seasons: [{ season: 1, episodes: eps(27) }] });
  expect((await t.query(api.tmdb.season, { id: show, season: 1 }))!.episodes).toHaveLength(27);
});

test("an episode that hasn't aired can't be marked watched; finishing stops at the last one that has", async () => {
  const { t, asAna, show } = await setup(); // seasons [10, 8]
  const store = (airDate?: string) =>
    t.mutation(internal.tmdb.storeDetails, {
      id: show, overview: "", rating: 8, voteCount: 5, credits: { makers: [] }, regions: {}, seasons: [10, 8], latestSeason: { n: 2, airDate: "2020-01-01" },
      ...(airDate ? { nextAir: { season: 2, episode: 8, airDate } } : {}),
    });
  await store("2999-01-01");
  const entryId = await asAna.mutation(api.lists.add, { showId: show });
  const entry = () => t.run((ctx) => ctx.db.get(entryId));
  await expect(asAna.mutation(api.lists.update, { entryId, season: 2, episode: 8 })).rejects.toThrow(/isn't out until/);
  await asAna.mutation(api.lists.update, { entryId, season: 2, episode: 7 });
  expect(await entry()).toMatchObject({ status: "watching", episode: 7 });
  await asAna.mutation(api.lists.update, { entryId, status: "finished" });
  expect(await entry()).toMatchObject({ status: "finished", season: 2, episode: 7 });
  await store("2999-01-01");
  expect(await entry()).toMatchObject({ status: "finished" }); // the next one still isn't out
  await store();
  expect(await entry()).toMatchObject({ status: "watching", season: 2, episode: 7 });
  await t.run((ctx) => ctx.db.patch(show, { nextAir: { season: 1, episode: 1, airDate: "2999-01-01" } }));
  await expect(asAna.mutation(api.lists.update, { entryId, status: "finished" })).rejects.toThrow(/isn't out until/);
});

test("adding a series without seasons fetches them once, and list rows leave out the heavy fields", async () => {
  vi.useFakeTimers(); // the scheduled fetch stays queued
  try {
    const { t, asAna, show } = await setup();
    const bare = await t.run((ctx) => ctx.db.insert("shows", { tmdbId: 2, type: "tv", title: "Bare", overview: "Long text", rating: 0, voteCount: 0 }));
    for (const showId of [show, bare, bare]) await asAna.mutation(api.lists.add, { showId });
    const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
    expect(jobs.map((j) => j.args[0].id)).toEqual([bare]);

    const [list] = (await asAna.query(api.lists.mine, {}))!;
    const rows = await asAna.query(api.lists.entries, { listId: list._id });
    expect(rows).toHaveLength(2);
    for (const r of rows) expect(r.show).not.toHaveProperty("overview");
  } finally {
    vi.useRealTimers();
  }
});

test("wrapped names the favourite director, the top picks and the deepest cut", async () => {
  const { t, asAna, show } = await setup(); // Overclock has 5 votes
  const films = await t.run((ctx) =>
    Promise.all(
      ["A", "B", "Unseen"].map((title, i) =>
        ctx.db.insert("shows", { tmdbId: 10 + i, type: "movie", title, overview: "", rating: 7, voteCount: 9000, credits: { makers: ["Greta"] } }),
      ),
    ),
  );
  const [a, b] = [await asAna.mutation(api.lists.add, { showId: films[0] }), await asAna.mutation(api.lists.add, { showId: films[1] })];
  await asAna.mutation(api.lists.add, { showId: films[2] }); // still on "want"
  await asAna.mutation(api.lists.update, { entryId: a, status: "finished", rating: 6 });
  expect((await asAna.query(api.stats.wrapped, {}))!.director).toBeNull(); // one film isn't a favourite

  await asAna.mutation(api.lists.update, { entryId: b, status: "finished", rating: 9 });
  await asAna.mutation(api.lists.update, { entryId: await asAna.mutation(api.lists.add, { showId: show }), status: "finished" });
  const w = (await asAna.query(api.stats.wrapped, {}))!;
  expect(w.director).toMatchObject({ name: "Greta", count: 2 });
  expect(w.creator).toBeNull();
  expect(w.topPicks.map((s) => s.title)).toEqual(["B", "A", "Overclock"]);
  expect(w.deepCut).toMatchObject({ title: "Overclock", votes: 5 });
});

test("a taste buddy is the closest real account, and nothing says who", async () => {
  const { t, ivo, asAna, asIvo } = await setup();
  const guest = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
  const asGuest = t.withIdentity({ subject: `${guest}|s3` });
  const shows = await t.run((ctx) =>
    Promise.all([1, 2, 3, 4].map((i) => ctx.db.insert("shows", { tmdbId: 20 + i, type: "movie", title: `Film ${i}`, overview: "", rating: 7, voteCount: 50, genres: [27] }))),
  );
  const watch = async (as: typeof asAna, ids: typeof shows) => {
    for (const showId of ids) await as.mutation(api.lists.update, { entryId: await as.mutation(api.lists.add, { showId }), status: "finished" });
  };
  await watch(asAna, shows);
  await watch(asGuest, shows); // a perfect match, but a guest
  await watch(asIvo, shows.slice(0, 2));
  expect(await asAna.query(api.stats.tasteBuddy, {})).toBeNull(); // two in common isn't enough

  await watch(asIvo, [shows[2]]);
  const buddy = await asAna.query(api.stats.tasteBuddy, {});
  expect(buddy).toEqual({ match: 75, genres: ["Horror"] });
  expect(JSON.stringify(buddy)).not.toContain(ivo);
  expect(await asGuest.query(api.stats.tasteBuddy, {})).toBeNull();
  expect(await t.query(api.stats.tasteBuddy, {})).toBeNull();
});

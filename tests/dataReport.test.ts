import assert from "node:assert/strict";
import { test } from "vitest";
import { dataReportHtml } from "../src/lib/dataReport.ts";

test("the data report escapes everything people typed, including other people's list names", () => {
  const html = dataReportHtml({
    exportedAt: "2026-12-02T10:00:00.000Z",
    account: { name: "Ana", email: "ana@example.com", anonymous: false, createdAt: "2026-01-01T00:00:00.000Z", signInMethods: ["password"] },
    lists: [],
    followedLists: [{ name: "<img src=x onerror=alert(1)>", owner: "Ivo", followedAt: "2026-02-01T00:00:00.000Z" }],
    reviews: [{ title: "Overclock", type: "tv", tmdbId: 1, verdict: "love", text: "a & b", updatedAt: "2026-03-01T00:00:00.000Z" }],
    wrappedLinkOn: false,
    notificationDevices: 0,
  });
  assert.ok(!html.includes("<img"));
  assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;"));
  assert.ok(html.includes("a &amp; b"));
});

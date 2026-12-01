import assert from "node:assert/strict";
import { test } from "vitest";
import { providerLink } from "../src/lib/providers.ts";

test("providerLink searches known services and falls back to JustWatch", () => {
  assert.deepEqual(providerLink("Netflix Standard with Ads", "Dune: Part Two"), { href: "https://www.netflix.com/search?q=Dune%3A%20Part%20Two", direct: true });
  assert.equal(providerLink("HBO Max Amazon Channel", "X")?.href.startsWith("https://www.primevideo.com/"), true);
  assert.deepEqual(providerLink("SkyShowtime", "X", "https://www.themoviedb.org/tv/1/watch"), { href: "https://www.themoviedb.org/tv/1/watch", direct: false });
  assert.equal(providerLink("SkyShowtime", "X"), undefined);
});

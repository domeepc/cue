import assert from "node:assert/strict";
import { test } from "vitest";
import { oauthRedirect } from "../convex/auth.ts";

test("Google sign-in returns to the origin it started on, and nowhere else", async () => {
  process.env.SITE_URL = "https://www.cuefind.org/";
  const go = (redirectTo: string) => oauthRedirect({ redirectTo });
  assert.equal(await go("https://www.cuefind.org/show/abc"), "https://www.cuefind.org/show/abc");
  // The bare domain serves the app too; sending it to www would lose the verifier kept in its storage.
  assert.equal(await go("https://cuefind.org/lists?x=1"), "https://cuefind.org/lists?x=1");
  assert.equal(await go("https://cuefind.org"), "https://cuefind.org");
  assert.equal(await go("/lists"), "https://www.cuefind.org/lists");
  await assert.rejects(go("https://cuefind.org.evil.com/"));
  await assert.rejects(go("https://evil.com/?https://cuefind.org/"));
});

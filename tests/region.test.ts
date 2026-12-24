import assert from "node:assert/strict";
import { test } from "vitest";
import { countryName } from "../src/lib/region.ts";

test("countryName adds \"the\" only where English needs it", () => {
  assert.equal(countryName("US"), "the United States");
  assert.equal(countryName("HR"), "Croatia");
});

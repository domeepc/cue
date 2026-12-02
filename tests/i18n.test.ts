import assert from "node:assert/strict";
import { test } from "vitest";
import { resolveLang, translate } from "../src/lib/i18n.ts";

test("English is the default unless the viewer opts in", () => {
  assert.equal(resolveLang(undefined, "HR"), "en");
  assert.equal(resolveLang(null, "DE"), "en");
  assert.equal(resolveLang("en", "FR"), "en");
});

test("auto follows the country, English when there's no dictionary", () => {
  assert.equal(resolveLang("auto", "HR"), "hr");
  assert.equal(resolveLang("auto", "AT"), "de");
  assert.equal(resolveLang("auto", "MX"), "es");
  assert.equal(resolveLang("auto", "JP"), "en");
});

test("an explicit language wins over the country; unknown codes fall back", () => {
  assert.equal(resolveLang("fr", "HR"), "fr");
  assert.equal(resolveLang("xx", "HR"), "en");
});

test("translate falls back to English and fills placeholders", () => {
  assert.equal(translate("hr", "nav.lists"), "Moji popisi");
  assert.equal(translate("xx", "nav.lists"), "My lists");
  assert.equal(translate("en", "search.none", { q: "Dune" }), "Nothing found for “Dune”.");
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { shouldPlayIntro } from "../../src/lib/session.ts";

const home = { pathname: "/", hash: "", search: "", played: false, tier: "full" as const };

test("plays on a fresh visit to home", () => assert.equal(shouldPlayIntro(home), true));
test("plays on the light tier too", () => assert.equal(shouldPlayIntro({ ...home, tier: "light" }), true));
test("never on calm (reduced motion)", () => assert.equal(shouldPlayIntro({ ...home, tier: "calm" }), false));
test("once per session", () => assert.equal(shouldPlayIntro({ ...home, played: true }), false));
test("skipped on deep links", () => {
  assert.equal(shouldPlayIntro({ ...home, hash: "#book" }), false);
  assert.equal(shouldPlayIntro({ ...home, search: "?type=wedding" }), false);
  assert.equal(shouldPlayIntro({ ...home, pathname: "/weddings/" }), false);
});
test("?intro=1 forces it (QA), ?intro=0 suppresses it", () => {
  assert.equal(shouldPlayIntro({ ...home, played: true, search: "?intro=1" }), true);
  assert.equal(shouldPlayIntro({ ...home, search: "?intro=0" }), false);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { decideTier } from "../../src/lib/tier.ts";

const capable = { reducedMotion: false, saveData: false, webgl: true, deviceMemory: 8, cores: 8, fps: 60 };

test("a capable device gets the full tier", () => assert.equal(decideTier(capable), "full"));
test("reduced motion always gets calm", () => assert.equal(decideTier({ ...capable, reducedMotion: true }), "calm"));
test("Save-Data gets light", () => assert.equal(decideTier({ ...capable, saveData: true }), "light"));
test("no WebGL gets light", () => assert.equal(decideTier({ ...capable, webgl: false }), "light"));
test("a slow frame probe gets light", () => assert.equal(decideTier({ ...capable, fps: 38 }), "light"));
test("2 GB or 2 cores gets light", () => {
  assert.equal(decideTier({ ...capable, deviceMemory: 2 }), "light");
  assert.equal(decideTier({ ...capable, cores: 2 }), "light");
});
test("unknown memory/cores/fps don't downgrade", () =>
  assert.equal(decideTier({ reducedMotion: false, saveData: false, webgl: true }), "full"));
test("a valid ?tier= override wins; junk is ignored", () => {
  assert.equal(decideTier({ ...capable, reducedMotion: true, override: "full" }), "full");
  assert.equal(decideTier({ ...capable, override: "light" }), "light");
  assert.equal(decideTier({ ...capable, override: "turbo" }), "full");
});

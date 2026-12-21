import { test } from "node:test";
import assert from "node:assert/strict";
import { CUES, CUE_NAMES } from "../../src/lib/cues.ts";

const HEX = /^#[0-9a-f]{6}$/i;

test("every cue is defined with colours, a beam level and a dark theme colour", () => {
  assert.deepEqual(Object.keys(CUES).sort(), [...CUE_NAMES].sort());
  assert.equal(CUE_NAMES.length, 13);
  for (const [name, c] of Object.entries(CUES)) {
    for (const k of ["a", "b", "floor", "theme"] as const) assert.match(c[k], HEX, `${name}.${k}`);
    assert.ok(c.beam >= 0 && c.beam <= 1, `${name}.beam`);
    const lum = parseInt(c.theme.slice(1, 3), 16) + parseInt(c.theme.slice(3, 5), 16) + parseInt(c.theme.slice(5, 7), 16);
    assert.ok(lum < 3 * 48, `${name}.theme should be dark`);
  }
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { draftTimes, textLength, wordTimes } from "../../src/lib/draft.ts";

test("a line's length counts the characters it shows, through elements", () => {
  assert.equal(textLength("Real guests,"), 12);
  assert.equal(textLength(createElement("em", null, "real nights.")), 12);
  assert.equal(textLength(["The future of ", createElement("em", null, "moments.")]), 22);
  assert.equal(textLength(null), 0);
});

test("each line types after the last one starts, for a time set by its length, then fills", () => {
  const [a, b] = draftTimes([12, 40], 0.1);
  assert.equal(a.t0, 0.1);
  assert.ok(Math.abs(b.t0 - a.t0 - 0.22) < 1e-9);
  for (const l of [a, b]) {
    assert.ok(l.td >= 0.35 && l.td <= 0.9, `typing ${l.td}`);
    assert.ok(l.tf > l.t0 + l.td, "the words fill after the outline has typed");
  }
  assert.ok(b.td > a.td, "a longer line types for longer");
});

test("a line's words type back to back across it, then fill in order once the whole line has typed", () => {
  const [line] = draftTimes([13]); // "The future of": words at 0, 4 and 11
  const words = [[0, 3], [4, 6], [11, 2]].map(([from, len]) => wordTimes(line, 13, from, len));
  assert.equal(words[0].t0, line.t0);
  assert.ok(Math.abs(words[2].t0 + words[2].td - (line.t0 + line.td)) < 1e-9, "the last word ends as the line does");
  for (let i = 1; i < words.length; i++) {
    assert.ok(words[i].t0 >= words[i - 1].t0 + words[i - 1].td - 1e-9, "each word starts once the one before has typed");
    assert.ok(words[i].tf > words[i - 1].tf, "and fills after it");
  }
  assert.ok(words[0].tf >= line.t0 + line.td, "nothing fills before the whole line has typed");
});

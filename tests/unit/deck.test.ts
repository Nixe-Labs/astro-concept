import { test } from "node:test";
import assert from "node:assert/strict";
import { arrival, flight, layout, ringTurn, travel } from "../../src/lib/deck.ts";

test("the cloud and the ring lay out one pose per card, the same every time", () => {
  for (const kind of ["cloud", "ring"] as const)
    for (const tall of [false, true]) {
      const a = layout(kind, 38, tall);
      assert.equal(a.length, 38, kind);
      assert.deepEqual(layout(kind, 38, tall), a, `${kind} is deterministic`);
    }
});

test("the ring keeps every card the same distance from its axis", () => {
  const r = layout("ring", 38, false).map(({ p }) => Math.hypot(p[0], p[2]));
  for (const d of r) assert.ok(Math.abs(d - r[0]) < 1e-6, `${d} vs ${r[0]}`);
});

test("travel runs 0 → 1 as the section crosses the screen, 0.5 when it fills it", () => {
  const vh = 900;
  assert.equal(travel(vh, vh, vh), 0); // its top at the screen's bottom
  assert.equal(travel(0, vh, vh), 0.5); // filling the screen
  assert.equal(travel(-vh, vh, vh), 1); // its bottom at the screen's top
  assert.equal(travel(2 * vh, vh, vh), 0);
  assert.equal(travel(-3 * vh, vh, vh), 1);
});

test("the ring assembles as the section arrives, whichever way you come in", () => {
  assert.equal(arrival(0.05), 0);
  assert.equal(arrival(0.1), 0);
  assert.equal(arrival(0.45), 1);
  assert.equal(arrival(0.9), 1); // scrolling back up into it: already a ring
  for (let p = 0; p < 1; p += 0.01) assert.ok(arrival(p + 0.01) >= arrival(p));
});

test("the ring turns with the scroll but keeps its front cards facing you while it fills the screen", () => {
  assert.ok(Math.abs(ringTurn(0.8, 0) - ringTurn(0.2, 0)) > 1, "scrolling past turns it");
  const front = layout("ring", 38, false).slice(0, 10).map(({ p }) => Math.atan2(p[0], p[2]));
  for (let t = 0; t < 600; t += 0.37) {
    assert.ok(Math.abs(ringTurn(0.5, t)) <= 0.3 + 1e-9);
    for (const a of front) assert.ok(Math.cos(a + ringTurn(0.5, t)) > 0.2, `turned away at t=${t.toFixed(1)}`);
  }
});

test("a card's flight starts at 0, lands at 1 whatever its delay, and never goes back", () => {
  for (const d of [0, 0.1, 0.35]) {
    assert.equal(flight(0, d), 0);
    assert.equal(flight(1, d), 1);
    for (let t = 0; t < 1; t += 0.01) assert.ok(flight(t + 0.01, d) >= flight(t, d), `d=${d} t=${t.toFixed(2)}`);
  }
});

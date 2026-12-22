import { test } from "node:test";
import assert from "node:assert/strict";
import { framing, poseAt, SHOTS } from "../../src/lib/rig.ts";

test("the story starts on the hero shot and holds each beat's shot around its beat", () => {
  assert.deepEqual(poseAt(0).shot, SHOTS.hero);
  for (const [s, shot] of [[1, SHOTS.roam], [2, SHOTS.snap], [3, SHOTS.made], [4, SHOTS.print]] as const) {
    assert.deepEqual(poseAt(s).shot, shot, `at ${s}`);
    assert.deepEqual(poseAt(s + 0.1).shot, shot, `still at ${s + 0.1}`);
  }
});

test("between beats the camera moves without jumps", () => {
  for (let s = 0; s < 5.99; s += 0.01) {
    const a = poseAt(s).shot, b = poseAt(s + 0.01).shot;
    const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    assert.ok(d < 0.25, `jump of ${d.toFixed(3)} at s=${s.toFixed(2)}`);
  }
});

test("past the last beat it looks down at the floor the prints land on; before the first, on the hero", () => {
  assert.deepEqual(poseAt(5).shot, SHOTS.pile);
  assert.deepEqual(poseAt(9).shot, SHOTS.pile);
  assert.deepEqual(poseAt(-1).shot, SHOTS.hero);
});

test("the screen plays one clip per beat and dips only while it swaps", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((s) => poseAt(s).clip), [0, 1, 2, 3, 4, 4]);
  assert.equal(poseAt(1).screen, 1);
  assert.ok(poseAt(1.5).screen < 0.2);
});

test("framing: beside the copy on wide screens; above it, further off in the hero, on tall ones", () => {
  assert.deepEqual(framing(false), { frameX: 0.2, frameY: 0, back: 1 });
  const hero = framing(true, 0), beat = framing(true, 1);
  assert.ok(hero.back > beat.back && hero.frameY > beat.frameY);
  assert.deepEqual(framing(true, 5), beat);
});

test("the eyes change with the beat, and the print slides out just before the last one", () => {
  assert.deepEqual([0, 1, 2, 3].map((s) => poseAt(s).face), ["ring", "wink", "wow", "happy"]);
  assert.equal(poseAt(3).print, 0);
  assert.ok(poseAt(3.65).print > 0 && poseAt(3.65).print < 1);
  assert.equal(poseAt(4).print, 1);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { drawAstro } from "../../src/lib/xray.ts";

const box = (viewBox: string) => { const [x, y, w, h] = viewBox.split(" ").map(Number); return { x, y, w, h }; };

test("front on, the head, screen and print slot sit on Astro's centre line", () => {
  const { anchors } = drawAstro({ yaw: 0 });
  for (const p of ["head", "screen", "slot"] as const) assert.ok(Math.abs(anchors[p][0]) < 1, `${p} at x ${anchors[p][0]}`);
});

test("the parts run head, screen, print slot, base down the drawing", () => {
  const { anchors: a } = drawAstro({ yaw: 0.6, pitch: 0.15 });
  assert.ok(a.head[1] < a.screen[1] && a.screen[1] < a.slot[1] && a.slot[1] < a.base[1], JSON.stringify(a));
});

test("pulled apart, the head lifts clear of the body", () => {
  const still = drawAstro({ yaw: 0.6 }), apart = drawAstro({ yaw: 0.6, explode: 1 });
  assert.ok(still.anchors.head[1] - apart.anchors.head[1] > 50, `${still.anchors.head[1]} → ${apart.anchors.head[1]}`);
});

test("every part lands inside the drawing, and every line is made of numbers", () => {
  for (const o of [{ yaw: 0 }, { yaw: 0.6, explode: 1 }, { yaw: -0.45, rays: true }, { yaw: 0.5, print: 1 }, { yaw: 0.25, screen: "date" as const }, { yaw: 0.6, dims: true }]) {
    const d = drawAstro(o), b = box(d.viewBox);
    for (const [p, [x, y]] of Object.entries(d.anchors)) assert.ok(x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h, `${JSON.stringify(o)}: ${p}`);
    for (const path of [d.front, d.back, d.guide]) assert.ok(path.startsWith("M") && !/NaN|Infinity/.test(path), JSON.stringify(o));
  }
});

test("each line set can be dashed in step: its reach is its total length over its longest stroke", () => {
  // the draw-in dashes each stroke from its own start, so a path's dash length must be its longest stroke, not its total
  const lengths = (d: string) => d.split("M").filter(Boolean).map((sub) => {
    const pts = sub.split("L").map((p) => p.trim().split(" ").map(Number));
    return pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  });
  const d = drawAstro({ yaw: 0.62, pitch: 0.2, explode: 1 });
  for (const k of ["front", "back"] as const) {
    const ls = lengths(d[k]), want = ls.reduce((a, b) => a + b, 0) / Math.max(...ls);
    assert.ok(Math.abs(d.reach[k] - want) < 1e-6 * want, `${k}: ${d.reach[k]} vs ${want}`);
    assert.ok(d.reach[k] > 5, "many strokes, so far more than one stroke long");
  }
});

test("the Capture drawing frames the shot on Astro's screen: four corner marks", () => {
  const capture = { yaw: -0.45, pitch: 0.14, rays: true };
  const strokes = (d: string) => d.split("M").length - 1;
  const plain = drawAstro(capture), framed = drawAstro({ ...capture, screen: "frame" });
  assert.equal(strokes(framed.front) - strokes(plain.front), 4);
});

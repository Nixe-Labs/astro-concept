// Astro as an X-ray line drawing: its shape (astroShape) as rings, meridians and outlines, turned, tipped, pulled apart
// and projected flat (orthographic, y down, in hundredths of a world unit). Pure, so it's tested; XrayAstro draws it in
// the browser. Lines facing away come out separately, to be drawn fainter.
import { ARM, BASE, BODY_DEPTH, EAR, EYE, FACE_CAP, HEAD_R, HEAD_SCALE, HEAD_Y, NECK, PRINT, PROFILE, SCREEN, SHOULDER, SLOT_Y, SLOT_Z } from "./astroShape.ts";

type V3 = [number, number, number];
type V2 = [number, number];
export type Part = "head" | "screen" | "slot" | "base";

export interface DrawOptions {
  /** turn about the vertical, radians */
  yaw: number;
  /** tip toward the viewer, as if seen from a little above, radians */
  pitch?: number;
  /** 0 → 1: the head lifts, the screen comes forward, the arms swing out, the base drops */
  explode?: number;
  /** 0 → 1: a print slides out of the slot */
  print?: number;
  /** on the screen: a date grid, or a viewfinder's corner marks framing the shot */
  screen?: "date" | "frame";
  /** a flash: rays from in front of the face */
  rays?: boolean;
  /** dimension lines beside and under Astro */
  dims?: boolean;
}

export interface Drawing {
  viewBox: string;
  /** lines facing the viewer, lines facing away, and construction (axis, ground, dimensions) */
  front: string;
  back: string;
  guide: string;
  /** where each part is in the drawing, for callouts */
  anchors: Record<Part, V2>;
  /** each line set's length in units of its longest stroke: its pathLength, so a draw-in dashes every stroke in step
   * (browsers restart the dash at each stroke) instead of finishing them all in the first few percent */
  reach: { front: number; back: number };
}

const S = 100;
const TAU = Math.PI * 2;
const HEAD_C: V3 = [0, HEAD_Y, 0];

type Group = "body" | "head" | "screen" | "slot" | "base" | "armL" | "armR";
/** solid: split by depth along the line; flat: front or back whole (a disc, the screen, a print) */
type Line = { pts: V3[]; group: Group; kind: "solid" | "flat" | "guide" };

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, s: V3): V3 => [a[0] * s[0], a[1] * s[1], a[2] * s[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** The body's radius at height y (its profile, straight between points; above the bottom edge). */
function radiusAt(y: number) {
  for (let i = 2; i < PROFILE.length; i++) {
    const [r1, y1] = PROFILE[i - 1], [r2, y2] = PROFILE[i];
    if (y <= y2) return r1 + ((r2 - r1) * (y - y1)) / (y2 - y1);
  }
  return 0;
}

/** A circle about `c` in the plane spanned by u and v. */
const circle = (c: V3, u: V3, v: V3, r: number, n = 32): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * TAU, a = r * Math.cos(t), b = r * Math.sin(t);
    return [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b, c[2] + u[2] * a + v[2] * b];
  });
/** A level ring of the body (squashed front to back) at height y. */
const bodyRing = (y: number, r: number, n = 36): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * TAU; return [r * Math.sin(t), y, r * BODY_DEPTH * Math.cos(t)]; });
/** The body's profile turned to angle t: a meridian, bottom edge to crown. */
const meridian = (t: number): V3[] => {
  const pts: V3[] = [];
  for (let i = 1; i < PROFILE.length; i++) {
    const [r1, y1] = PROFILE[i - 1], [r2, y2] = PROFILE[i];
    if (i === 1) continue; // the bottom face
    for (let k = 0; k < 2; k++) {
      const f = k / 2, r = r1 + (r2 - r1) * f, y = y1 + (y2 - y1) * f;
      pts.push([r * Math.sin(t), y, r * BODY_DEPTH * Math.cos(t)]);
    }
  }
  const [r, y] = PROFILE[PROFILE.length - 1];
  pts.push([r * Math.sin(t), y, r * BODY_DEPTH * Math.cos(t)]);
  return pts;
};
/** A point on the head (its sphere, then its scale and place). */
const onHead = (p: V3): V3 => add(scale(p, HEAD_SCALE), HEAD_C);
/** A point (x, y) in the screen's tilted plane, at depth z in front of it. */
const onScreenAt = (x: number, y: number, z = 0): V3 => {
  const t = SCREEN.tilt;
  return [x, SCREEN.y + y * Math.cos(t) - z * Math.sin(t), SCREEN.z + y * Math.sin(t) + z * Math.cos(t)];
};
/** A rectangle w × h in the screen's tilted plane, at depth z in front of it, centred at (cx, cy) on it. */
const onScreen = (w: number, h: number, z = 0, cx = 0, cy = 0): V3[] =>
  ([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]] as const).map(([sx, sy]) => onScreenAt(cx + (sx * w) / 2, cy + (sy * h) / 2, z));

/** Astro's lines in world space, before pulling apart or turning. */
function lines(o: DrawOptions): Line[] {
  const L: Line[] = [];
  const solid = (group: Group, pts: V3[]) => L.push({ pts, group, kind: "solid" });
  const flat = (group: Group, pts: V3[]) => L.push({ pts, group, kind: "flat" });

  // body: level rings and meridians of the lathe; the two meridians on its edges as seen from here outline it
  for (const y of [0.18, 0.55, 0.9, 1.6, 2.2, 2.8, 3.2, 3.45, 3.7, 3.86]) solid("body", bodyRing(y, radiusAt(y)));
  for (let k = 0; k < 12; k++) solid("body", meridian((k / 12) * TAU));
  const edge = Math.atan2(Math.cos(o.yaw), BODY_DEPTH * Math.sin(o.yaw));
  solid("body", meridian(edge));
  solid("body", meridian(edge + Math.PI));
  // the drive base under it, and the neck
  solid("base", bodyRing(0, BASE.r));
  solid("base", bodyRing(BASE.h, BASE.r));
  solid("body", circle([0, NECK.y - NECK.h / 2, 0], [0, 0, 1], [1, 0, 0], NECK.bottom));
  solid("body", circle([0, NECK.y + NECK.h / 2, 0], [0, 0, 1], [1, 0, 0], NECK.top));

  // head: latitude rings and meridians of its sphere, the face's rim, the ring eyes, the ear pods
  for (const e of [-0.75, -0.35, 0, 0.4, 0.85]) {
    const r = HEAD_R * Math.cos(e);
    solid("head", circle([0, HEAD_R * Math.sin(e), 0], [0, 0, 1], [1, 0, 0], r).map(onHead));
  }
  for (let k = 0; k < 8; k++) {
    const t = (k / 8) * Math.PI;
    solid("head", circle([0, 0, 0], [Math.sin(t), 0, Math.cos(t)], [0, 1, 0], HEAD_R).map(onHead));
  }
  const cap = Math.sin(FACE_CAP) * HEAD_R, capZ = Math.cos(FACE_CAP) * HEAD_R;
  flat("head", circle([0, 0, capZ], [1, 0, 0], [0, 1, 0], cap, 40).map(onHead));
  for (const s of [-1, 1]) {
    const x = s * EYE.x, y = EYE.y, n = norm([x, y, Math.sqrt(HEAD_R * HEAD_R - x * x - y * y)]);
    const u = norm(cross([0, 1, 0], n)), v = cross(n, u);
    flat("head", circle(scale(n, [HEAD_R, HEAD_R, HEAD_R]), u, v, EYE.r, 20).map(onHead));
    flat("head", circle([s * EAR.x, EAR.y, EAR.z], [0, 1, 0], [0, 0, 1], EAR.r, 24).map(onHead));
    flat("head", circle([s * (EAR.x + EAR.depth / 2 + 0.001), EAR.y, EAR.z], [0, 1, 0], [0, 0, 1], EAR.ring, 20).map(onHead));
  }

  // shoulders and arms
  for (const s of [-1, 1]) {
    const g: Group = s < 0 ? "armL" : "armR";
    const c: V3 = [s * SHOULDER.x, SHOULDER.y, 0];
    solid(g, circle(c, [1, 0, 0], [0, 1, 0], SHOULDER.r, 32));
    solid(g, circle(c, [0, 0, 1], [0, 1, 0], SHOULDER.r, 32));
    const a: V3 = [s * ARM.from[0], ARM.from[1], ARM.from[2]], b: V3 = [s * ARM.to[0], ARM.to[1], ARM.to[2]];
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), side = norm(cross(d, [0, 0, 1])), out = cross(side, d);
    for (const w of [side, out]) for (const k of [-1, 1]) solid(g, [add(a, scale(w, [k * ARM.r, k * ARM.r, k * ARM.r])), add(b, scale(w, [k * ARM.r, k * ARM.r, k * ARM.r]))]);
    solid(g, circle(b, side, out, ARM.r, 24));
  }

  // the touchscreen: bezel and picture; a date or a viewfinder on it when asked
  flat("screen", onScreen(SCREEN.w, SCREEN.h));
  flat("screen", onScreen(SCREEN.pw, SCREEN.ph, 0.0365));
  if (o.screen === "date") {
    const cw = SCREEN.pw / 7.6, ch = cw * 0.86;
    flat("screen", onScreen(SCREEN.pw * 0.8, ch * 0.7, 0.04, 0, SCREEN.ph * 0.36));
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) flat("screen", onScreen(cw * 0.78, ch * 0.78, 0.04, (c - 3) * cw, SCREEN.ph * 0.18 - r * ch));
    const pick = onScreenAt(1 * cw, SCREEN.ph * 0.18 - 2 * ch, 0.04);
    const n = norm([0, -Math.sin(SCREEN.tilt), Math.cos(SCREEN.tilt)]);
    flat("screen", circle(pick, [1, 0, 0], cross(n, [1, 0, 0]), cw * 0.62, 28));
  }
  if (o.screen === "frame") {
    const w = SCREEN.pw * 0.74, h = SCREEN.ph * 0.6, a = 0.18;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const x = (sx * w) / 2, y = (sy * h) / 2;
      flat("screen", [onScreenAt(x, y - sy * a, 0.04), onScreenAt(x, y, 0.04), onScreenAt(x - sx * a, y, 0.04)]);
    }
  }

  // the print slot, and a print sliding out of it
  const slot = (w: number, h: number, z: number, y: number, tilt: number): V3[] =>
    ([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]] as const).map(([sx, sy]) => [(sx * w) / 2, y + (sy * h) / 2 * Math.cos(tilt), z + (sy * h) / 2 * Math.sin(tilt)]);
  flat("slot", slot(PRINT.w + 0.08, 0.035, SLOT_Z, SLOT_Y, -0.2));
  if (o.print) {
    const h = PRINT.h * o.print, z = 0.42 + 0.24 * o.print + 0.08;
    flat("slot", slot(PRINT.w, h, z, SLOT_Y - h / 2, -0.22 * o.print));
    flat("slot", slot(PRINT.w * 0.84, h * 0.72, z + 0.01, SLOT_Y - h * 0.44, -0.22 * o.print));
  }

  // construction: the axis and the ground
  L.push({ pts: [[0, -0.3, 0], [0, 5.5, 0]], group: "body", kind: "guide" });
  L.push({ pts: bodyRing(0, 1.4, 48), group: "base", kind: "guide" });
  return L;
}

/** How far each group moves when Astro is pulled apart. */
function apart(g: Group, e: number): V3 {
  if (g === "head") return [0, 0.95 * e, 0];
  if (g === "screen") return [0, 0.1 * e, 0.85 * e];
  if (g === "slot") return [0, -0.1 * e, 0.55 * e];
  if (g === "base") return [0, -0.45 * e, 0];
  if (g === "armL") return [-0.4 * e, 0.12 * e, 0.1 * e];
  if (g === "armR") return [0.4 * e, 0.12 * e, 0.1 * e];
  return [0, 0, 0];
}

/** Where each part's callout points, in world space before pulling apart. */
const ANCHORS: Record<Part, [V3, Group]> = {
  head: [[0, HEAD_Y + 0.02, HEAD_R + 0.02], "head"],
  screen: [[0, SCREEN.y + 0.2, SCREEN.z + 0.04], "screen"],
  slot: [[0, SLOT_Y, SLOT_Z + 0.04], "slot"],
  base: [[0, 0.05, BASE.r * BODY_DEPTH], "base"],
};

export function drawAstro(o: DrawOptions): Drawing {
  const yaw = o.yaw, pitch = o.pitch ?? 0, e = o.explode ?? 0;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const view = (p: V3) => {
    const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy;
    return { x: x * S, y: -(p[1] * cp - z * sp) * S, depth: p[1] * sp + z * cp };
  };
  const runs = { front: [] as V2[][], back: [] as V2[][], guide: [] as V2[][] };
  for (const line of lines(o)) {
    const off = apart(line.group, e);
    const pts = line.pts.map((p) => add(p, off));
    const v = pts.map(view);
    if (line.kind === "guide") {
      runs.guide.push(v.map((q) => [q.x, q.y]));
      continue;
    }
    // facing the viewer or away: against the axis of the head or the body at the same height
    const axis = (p: V3) => view(add(line.group === "head" ? HEAD_C : [0, p[1] - off[1], 0], off)).depth;
    if (line.kind === "flat") {
      const n = pts.length, c: V3 = [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n, pts.reduce((s, p) => s + p[2], 0) / n];
      runs[view(c).depth >= axis(c) - 1e-3 ? "front" : "back"].push(v.map((q) => [q.x, q.y]));
      continue;
    }
    let run: V2[] = [], side: "front" | "back" | null = null;
    for (let i = 0; i < pts.length; i++) {
      const s = v[i].depth >= axis(pts[i]) - 1e-3 ? "front" : "back";
      if (side && s !== side) {
        run.push([v[i].x, v[i].y]);
        runs[side].push(run);
        run = [];
      }
      side = s;
      run.push([v[i].x, v[i].y]);
    }
    if (side && run.length > 1) runs[side].push(run);
  }

  // extras drawn flat: a flash from in front of the face, dimension lines beside and under
  const pt = (p: V3, g: Group) => { const q = view(add(p, apart(g, e))); return [q.x, q.y] as V2; };
  if (o.rays) {
    // a starburst in front of the face, off to one side: the flash going off
    const [fx, fy] = pt([0.75, HEAD_Y + 0.35, HEAD_R + 0.45], "head");
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU, r0 = 12, r1 = k % 2 ? 30 : 46;
      runs.front.push([[fx + Math.cos(a) * r0, fy + Math.sin(a) * r0], [fx + Math.cos(a) * r1, fy + Math.sin(a) * r1]]);
    }
  }
  const all = [...runs.front, ...runs.back].flat();
  const minX = Math.min(...all.map((p) => p[0])), maxX = Math.max(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1])), maxY = Math.max(...all.map((p) => p[1]));
  if (o.dims) {
    const x = minX - 36, tick = 9;
    runs.guide.push([[x, minY], [x, maxY]], [[x - tick, minY], [x + tick, minY]], [[x - tick, maxY], [x + tick, maxY]]);
    const y = maxY + 30;
    runs.guide.push([[minX, y], [maxX, y]], [[minX, y - tick], [minX, y + tick]], [[maxX, y - tick], [maxX, y + tick]]);
  }

  const anchors = Object.fromEntries(Object.entries(ANCHORS).map(([k, [p, g]]) => [k, pt(p, g)])) as Record<Part, V2>;
  const every = [...all, ...runs.guide.flat()];
  const pad = 26;
  const bx = Math.min(...every.map((p) => p[0])) - pad, by = Math.min(...every.map((p) => p[1])) - pad;
  const bw = Math.max(...every.map((p) => p[0])) + pad - bx, bh = Math.max(...every.map((p) => p[1])) + pad - by;
  // whole units are a hundredth of Astro's height apart: finer than a pixel at the sizes it's drawn
  const strokes = (rs: V2[][]) => rs.filter((r) => r.length > 1).map((r) => r.map(([x, y]) => [Math.round(x), Math.round(y)] as V2));
  const d = (rs: V2[][]) => strokes(rs).map((r) => "M" + r.map(([x, y]) => `${x} ${y}`).join("L")).join("");
  const reach = (rs: V2[][]) => {
    const ls = strokes(rs).map((r) => r.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - r[i][0], p[1] - r[i][1]), 0));
    return ls.reduce((a, b) => a + b, 0) / Math.max(1, ...ls);
  };
  return {
    viewBox: [bx, by, bw, bh].map((n) => n.toFixed(1)).join(" "), front: d(runs.front), back: d(runs.back), guide: d(runs.guide), anchors,
    reach: { front: reach(runs.front), back: reach(runs.back) },
  };
}

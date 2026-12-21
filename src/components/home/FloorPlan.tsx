"use client";
import "@/styles/fp.css";
import { useEffect, useRef, type CSSProperties } from "react";
import RackTitle from "@/components/ui/RackTitle";
import { notTypical } from "@/lib/content";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { useTier, useTierReady } from "@/lib/stage";
import { sound } from "@/lib/sound";

/*
 * Scene 3, "the corner vs the floor" (spec §7.3): an overhead venue plot drawn like a lighting designer's plot.
 * Scrubbed: the follow spot leaves the lonely corner booth, finds Astro at the entry, and follows it table to table;
 * each table it reaches flashes, lights up cyan and gets a print. Two compositions of the same room: portrait for
 * phones, wide for desktop (CSS shows one; the scrub is built for whichever is showing).
 */

type P = readonly [number, number];
type Rect = readonly [number, number, number, number]; // x, y, w, h
interface Table { c: P; side: number } // side: where Astro parks, in degrees around the table
interface Plan {
  vb: P;
  room: Rect;
  door: P; // gap in the bottom wall, x1..x2
  stage: Rect;
  stageVertical: boolean;
  truss: readonly [P, P]; // the lighting bar the follow spot hangs from (its middle)
  dance: Rect;
  bar: Rect;
  stools: P[];
  booth: P; // top-left of the booth box
  curtain: "top" | "bottom"; // the booth's open side; its light spills from there along the wall, onto nobody
  astro: P;
  tag: { at: P; anchor: "start" | "middle" }; // Astro's name tag sits on the aisle side, clear of every table
  tables: Table[]; // in the order Astro visits them
  labels: { t: string; at: P; rot?: number; anchor?: "start" | "middle" }[];
}

const R = 14; // table radius
const SEAT = 19; // chairs ring
const PARK = 31; // Astro parks this far from a table's centre
const POOL = 40; // follow-spot pool radius on its target
const BOOTH: P = [40, 34];
// who sits where (8 chairs a table) and how each print lands — fixed, so server and client draw the same room
const SEATED = [0b11011011, 0b10110111, 0b11101101, 0b01111011, 0b11011110, 0b10111101];
const TILT = [-14, 9, -6, 12, -10, 7];
// dancers, as fractions of the dance floor
const DANCERS: P[] = [[0.18, 0.26], [0.42, 0.16], [0.7, 0.3], [0.86, 0.14], [0.3, 0.55], [0.56, 0.48], [0.8, 0.62], [0.14, 0.82], [0.48, 0.8], [0.68, 0.88]];

// Phone: Astro zigzags up the centre aisle from the entry to the dance floor, tables left and right.
// 0.85 wide-to-tall, so the room fills a 393×659 Safari viewport edge to edge.
const TALL: Plan = {
  vb: [360, 424],
  room: [10, 10, 340, 392],
  door: [248, 298],
  stage: [104, 10, 152, 36],
  stageVertical: false,
  truss: [[96, 53], [264, 53]],
  dance: [116, 64, 128, 66],
  bar: [18, 160, 15, 104],
  stools: [170, 186, 202, 218, 234, 250].map((y) => [42, y] as P),
  booth: [20, 358],
  curtain: "top",
  astro: [273, 370],
  tag: { at: [0, -21], anchor: "middle" },
  // parking angles keep the tag above Astro at least 3 units clear of every chair, guest and label at each stop
  tables: [
    { c: [122, 342], side: 2 },
    { c: [286, 298], side: 178 },
    { c: [130, 256], side: -6 },
    { c: [280, 214], side: 190 },
    { c: [120, 182], side: -2 },
    { c: [300, 148], side: 182 },
  ],
  labels: [
    { t: "STAGE", at: [180, 30] },
    { t: "DANCE FLOOR", at: [180, 142] },
    { t: "BAR", at: [25.5, 212], rot: -90 },
    { t: "PHOTO BOOTH", at: [68, 375], anchor: "start" },
    { t: "ENTRY", at: [273, 416] },
  ],
};

// Desktop: the same night in a wider room; Astro zigzags along the floor from the entry to the dance floor.
const WIDE: Plan = {
  vb: [600, 468],
  room: [10, 10, 580, 434],
  door: [212, 262],
  stage: [544, 112, 46, 212],
  stageVertical: true,
  truss: [[534, 102], [534, 334]],
  dance: [416, 136, 108, 164],
  bar: [150, 18, 190, 15],
  stools: [162, 183, 204, 225, 246, 267, 288, 309, 330].map((x) => [x, 42] as P),
  booth: [18, 18],
  curtain: "bottom",
  astro: [237, 410],
  tag: { at: [11, 0.5], anchor: "start" },
  tables: [
    { c: [100, 316], side: -92 },
    { c: [158, 172], side: 86 },
    { c: [222, 322], side: -86 },
    { c: [284, 168], side: 96 },
    { c: [346, 318], side: -90 },
    { c: [358, 108], side: 82 }, // its tag clears the dance floor's corner
  ],
  labels: [
    { t: "STAGE", at: [567, 218], rot: 90 },
    { t: "DANCE FLOOR", at: [470, 316] },
    { t: "BAR", at: [245, 26] },
    { t: "PHOTO BOOTH", at: [18, 66], anchor: "start" }, // under the booth: beside it, it would run into the bar
    { t: "ENTRY", at: [237, 458] },
  ],
};

const r1 = (n: number) => Math.round(n * 10) / 10;
const polar = (c: P, r: number, deg: number): P => [r1(c[0] + r * Math.cos((deg * Math.PI) / 180)), r1(c[1] + r * Math.sin((deg * Math.PI) / 180))];
const stopOf = (t: Table) => polar(t.c, PARK, t.side);
const middle = (p: Plan): P => [p.room[0] + p.room[2] / 2, p.room[1] + p.room[3] / 2];
/** Where the follow spot opens: on the booth, nudged toward the room so the pool never spills past the walls. */
function spotStart(p: Plan): P {
  const b: P = [p.booth[0] + BOOTH[0] / 2, p.booth[1] + BOOTH[1] / 2], m = middle(p);
  const k = 16 / Math.hypot(m[0] - b[0], m[1] - b[1]);
  return [r1(b[0] + (m[0] - b[0]) * k), r1(b[1] + (m[1] - b[1]) * k)];
}

/** Astro's route: a Catmull-Rom curve from the entry through every table stop, one cubic per leg. */
function legs(pts: P[]): string[] {
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  return pts.slice(1).map((b, k) => {
    const a = pts[k], p0 = at(k - 1), p3 = at(k + 2);
    const c1 = [r1(a[0] + (b[0] - p0[0]) / 6), r1(a[1] + (b[1] - p0[1]) / 6)];
    const c2 = [r1(b[0] - (p3[0] - a[0]) / 6), r1(b[1] - (p3[1] - a[1]) / 6)];
    return `M${a}C${c1} ${c2} ${b}`;
  });
}

const dot = ([x, y]: P, r: number) => `M${r1(x - r)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

function Plot({ plan, id }: { plan: Plan; id: "tall" | "wide" }) {
  const u = (n: string) => `fp-${n}-${id}`;
  const [rx, ry, rw, rh] = plan.room;
  const bottom = ry + rh;
  const [d1, d2] = plan.door;
  const dw = (d2 - d1) / 2;
  const [bx, by] = plan.booth;
  const up = plan.curtain === "top";
  const edge = up ? by : by + BOOTH[1];
  const apex: P = [bx + BOOTH[0] / 2, up ? by - 3 : edge + 3];
  const aim = up ? -80 : 80;
  const cone = `M${apex}L${polar(apex, 104, aim - 22)}A104 104 0 0 1 ${polar(apex, 104, aim + 22)}Z`;
  const [sx, sy, sw, sh] = plan.stage;
  const [fx, fy, fw, fh] = plan.dance;
  const [ax, ay] = plan.truss[0], [bx2, by2] = plan.truss[1];
  const fixtures = Array.from({ length: 8 }, (_, k) => {
    const t = (k + 0.5) / 8;
    return [r1(ax + (bx2 - ax) * t), r1(ay + (by2 - ay) * t)] as P;
  });
  const route = legs([plan.astro, ...plan.tables.map(stopOf)]);

  return (
    <svg className={`fp-svg fp-svg--${id}`} viewBox={`0 0 ${plan.vb[0]} ${plan.vb[1]}`} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={u("pool")}>
          <stop offset="0" stopColor="#eef5ff" stopOpacity="0.3" />
          <stop offset="0.62" stopColor="#d7e2ea" stopOpacity="0.14" />
          <stop offset="0.9" stopColor="#d7e2ea" stopOpacity="0.06" />
          <stop offset="1" stopColor="#d7e2ea" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={u("beam")}>
          <stop offset="0" stopColor="#eef5ff" stopOpacity="0" />
          <stop offset="1" stopColor="#eef5ff" stopOpacity="0.1" />
        </linearGradient>
        <radialGradient id={u("cone")} gradientUnits="userSpaceOnUse" cx={apex[0]} cy={apex[1]} r="104">
          <stop offset="0" stopColor="#ffbe7a" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ffb46b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("burst")}>
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.18" stopColor="#fff" />
          <stop offset="0.38" stopColor="#bff1ff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#00c8ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("halo")}>
          <stop offset="0" stopColor="#00c8ff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#00c8ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("house")}>
          <stop offset="0" stopColor="#ffd2a0" stopOpacity="0.09" />
          <stop offset="1" stopColor="#ffd2a0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("wash")}>
          <stop offset="0" stopColor="#00c8ff" stopOpacity="0.1" />
          <stop offset="1" stopColor="#00c8ff" stopOpacity="0" />
        </radialGradient>
        {/* the prints' shots: one gradient across the 2×2, so each shot is lit differently */}
        <linearGradient id={u("shots")} x2="1" y2="1">
          <stop offset="0" stopColor="#4a2f8f" />
          <stop offset="0.5" stopColor="#a8326f" />
          <stop offset="1" stopColor="#1d6f96" />
        </linearGradient>
        <pattern id={u("grid")} width="8" height="8" patternUnits="userSpaceOnUse" x={fx} y={fy}>
          <path d="M8 0V8H0" className="fp-grid" />
        </pattern>
      </defs>

      <rect className="fp-house" x={rx} y={ry} width={rw} height={rh} fill={`url(#${u("house")})`} />
      <rect className="fp-wash" x={rx} y={ry} width={rw} height={rh} fill={`url(#${u("wash")})`} />

      <g className="fp-spot">
        <path className="fp-beam" d="M0 0L1-1V1Z" transform="scale(0)" fill={`url(#${u("beam")})`} />
        <g className="fp-pool" transform={`translate(${spotStart(plan)})`}>
          <circle className="fp-pool__fill" r={POOL * 1.35} fill={`url(#${u("pool")})`} />
          <circle className="fp-pool__ring" r={POOL * 1.35} />
        </g>
      </g>

      <g className="fp-room">
        <path className="fp-wall" d={`M${d1} ${bottom}H${rx}V${ry}H${rx + rw}V${bottom}H${d2}`} />
        <path className="fp-line" d={`M${d1} ${bottom}v${-dw}M${d2} ${bottom}v${-dw}`} />
        <path className="fp-faint" d={`M${d1 + dw} ${bottom}A${dw} ${dw} 0 0 0 ${d1} ${bottom - dw}M${d1 + dw} ${bottom}A${dw} ${dw} 0 0 1 ${d2} ${bottom - dw}`} />
        <rect className="fp-line fp-solid" x={sx} y={sy} width={sw} height={sh} />
        <path className="fp-line" d={`M${plan.truss[0]}L${plan.truss[1]}`} />
        {fixtures.map((f, k) => (
          <rect key={k} className="fp-fixture" x={f[0] - (plan.stageVertical ? 5 : 1.7)} y={f[1] - (plan.stageVertical ? 1.7 : 0)}
            width={plan.stageVertical ? 5 : 3.4} height={plan.stageVertical ? 3.4 : 5} rx="0.8" />
        ))}
        {/* inline: .fp-line's fill: none would beat a fill attribute */}
        <rect className="fp-line" x={fx} y={fy} width={fw} height={fh} style={{ fill: `url(#${u("grid")})` }} />
        <rect className="fp-line fp-solid" x={plan.bar[0]} y={plan.bar[1]} width={plan.bar[2]} height={plan.bar[3]} rx="3" />
        <path className="fp-faint" d={plan.stools.map((s) => dot(s, 3)).join("")} />
        <path className="fp-crowd" d={[...plan.stools.filter((_, k) => k % 3 !== 2), ...DANCERS.map(([a, b]) => [r1(fx + a * fw), r1(fy + b * fh)] as P)].map((g) => dot(g, 2.3)).join("")} />
        {plan.labels.map((l) => (
          <text key={l.t} className="fp-lbl" x={l.at[0]} y={l.at[1]} textAnchor={l.anchor ?? "middle"}
            transform={l.rot ? `rotate(${l.rot} ${l.at[0]} ${l.at[1]})` : undefined} dominantBaseline="middle">{l.t}</text>
        ))}
      </g>

      <g className="fp-booth">
        <g className="fp-booth__light">
          <path d={cone} fill={`url(#${u("cone")})`} />
          <circle className="fp-booth__led" cx={bx + 8} cy={by + 8} r="1.6" />
        </g>
        <rect className="fp-line fp-solid" x={bx} y={by} width={BOOTH[0]} height={BOOTH[1]} rx="2" />
        <path className="fp-line" d={`M${bx + 2} ${edge}${`l3 ${up ? -3 : 3}l3 ${up ? 3 : -3}`.repeat(6)}`} />
      </g>

      <g className="fp-route">
        {route.map((d, k) => (
          <g key={k}>
            <path className="fp-leg fp-leg--glow" d={d} pathLength={1} />
            <path className="fp-leg fp-leg--core" d={d} pathLength={1} />
          </g>
        ))}
      </g>

      {plan.tables.map((t, i) => {
        const stop = stopOf(t);
        const chairs = Array.from({ length: 8 }, (_, k) => k * 45 + 22.5);
        return (
          <g key={i} className="fp-table" data-table={i} data-lit="false" transform={`translate(${t.c})`}>
            <circle className="fp-table__glow" r={R + 5} />
            <circle className="fp-table__ring" r={R} />
            <path className="fp-table__chairs" d={chairs.map((a) => `M${polar([0, 0], SEAT, a - 9)}A${SEAT} ${SEAT} 0 0 1 ${polar([0, 0], SEAT, a + 9)}`).join("")} />
            <path className="fp-table__guests" d={chairs.filter((_, k) => (SEATED[i] >> k) & 1).map((a) => dot(polar([0, 0], SEAT, a), 2.3)).join("")} />
            <g transform="translate(-4.5 -6.75)">
              {/* their 4×6, as the print scene draws it: four 4:5 shots in a 2×2 over a strip (names, a gold rule) */}
              <g className="fp-print" style={{ "--fx": `${r1(stop[0] - t.c[0])}px`, "--fy": `${r1(stop[1] - t.c[1])}px`, "--tilt": `${TILT[i]}deg` } as CSSProperties}>
                <rect width="9" height="13.5" rx="0.5" className="fp-print__paper" />
                <path d="M.8 .8h3.5v4.4H.8zM4.7 .8h3.5v4.4H4.7zM.8 5.6h3.5v4.4H.8zM4.7 5.6h3.5v4.4H4.7z" fill={`url(#${u("shots")})`} />
                <path className="fp-print__names" d="M2.2 11.4h4.6" />
                <path className="fp-print__rule" d="M3.4 12.6h2.2" />
              </g>
            </g>
            <g transform={`translate(${r1(stop[0] - t.c[0])} ${r1(stop[1] - t.c[1])})`}>
              <g className="fp-burst">
                <circle r="19" fill={`url(#${u("burst")})`} />
                <path d={Array.from({ length: 8 }, (_, k) => `M${polar([0, 0], 7, k * 45)}L${polar([0, 0], k % 2 ? 13 : 20, k * 45)}`).join("")} />
              </g>
            </g>
          </g>
        );
      })}

      <g className="fp-astro" transform={`translate(${plan.astro})`}>
        <circle className="fp-astro__halo" r="20" fill={`url(#${u("halo")})`} />
        <g className="fp-astro__bot">
          <rect x="-4.4" y="1.6" width="8.8" height="6.6" rx="2.6" className="fp-astro__shell" />
          <circle cy="-3.4" r="5.4" className="fp-astro__shell" />
          <rect x="-3.9" y="-6" width="7.8" height="5" rx="2.4" className="fp-astro__visor" />
          <path className="fp-astro__eyes" d={`${dot([-1.6, -3.5], 0.95)}${dot([1.6, -3.5], 0.95)}`} />
        </g>
        <text className="fp-lbl fp-astro__tag" x={plan.tag.at[0]} y={plan.tag.at[1]} textAnchor={plan.tag.anchor} dominantBaseline="middle">ASTRO</text>
      </g>
    </svg>
  );
}

/** One table lights when Astro reaches it: 35 + 10 per leg, after 7 of travel (timeline units, 0–100). */
const LIT_AT = TALL.tables.map((_, i) => 42 + i * 10);

function build(root: HTMLElement, wide: boolean, calm: boolean) {
  const plan = wide ? WIDE : TALL;
  const svg = root.querySelector<SVGSVGElement>(`.fp-svg--${wide ? "wide" : "tall"}`)!;
  const q = (s: string) => svg.querySelector<SVGElement>(s)!;
  const tables = [...root.querySelectorAll<SVGElement>("[data-table]")]; // both compositions share the lit state
  const cores = [...svg.querySelectorAll<SVGPathElement>(".fp-leg--core")];
  // each leg sampled once: getPointAtLength() inside the scrub would force a style recalc every frame
  const N = 64;
  const track = cores.map((p) => {
    const len = p.getTotalLength();
    return Array.from({ length: N + 1 }, (_, j) => p.getPointAtLength((j / N) * len));
  });
  const astro = q(".fp-astro"), pool = q(".fp-pool"), beam = q(".fp-beam");
  const discs = [q(".fp-pool__fill"), q(".fp-pool__ring")];
  const [[t1x, t1y], [t2x, t2y]] = plan.truss;
  const src = [(t1x + t2x) / 2, (t1y + t2y) / 2];
  const mid = middle(plan), spot0 = spotStart(plan);
  const S = { x: spot0[0], y: spot0[1], r: POOL * 1.35 };
  const drawSpot = () => {
    pool.setAttribute("transform", `translate(${S.x} ${S.y})`);
    discs.forEach((c) => c.setAttribute("r", String(S.r)));
    // the beam from the truss meets the pool along its tangents
    const dx = S.x - src[0], dy = S.y - src[1], d = Math.hypot(dx, dy), l2 = Math.max(d * d - S.r * S.r, 1);
    beam.setAttribute("transform", `translate(${src}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI}) scale(${l2 / d} ${(S.r * Math.sqrt(l2)) / d})`);
  };
  // Astro: one linear tween over the whole tour (p: 0 → legs); each leg is 70% travel, then a stop at the table
  const pairs = [...svg.querySelectorAll(".fp-route > g")].map((g) => [...g.querySelectorAll<SVGPathElement>(".fp-leg")]);
  const travel = gsap.parseEase("power2.inOut");
  const A = { p: 0 };
  let leg = -1;
  const drawAstro = (follow = true) => {
    const i = Math.min(cores.length - 1, Math.floor(A.p));
    const e = travel(Math.min(1, (A.p - i) / 0.7));
    if (i !== leg) {
      pairs.forEach((pair, k) => k !== i && pair.forEach((el) => (el.style.strokeDashoffset = k < i ? "0" : "1")));
      leg = i;
    }
    pairs[i].forEach((el) => (el.style.strokeDashoffset = String(1 - e)));
    const f = e * N, j = Math.min(N - 1, Math.floor(f)), a = track[i][j], b = track[i][j + 1];
    const x = a.x + (b.x - a.x) * (f - j), y = a.y + (b.y - a.y) * (f - j);
    astro.setAttribute("transform", `translate(${x} ${y})`);
    if (!follow) return;
    S.x = x;
    S.y = y;
    drawSpot();
  };

  let lit = -1, st: ScrollTrigger | undefined, clicked = 0;
  const lightTables = () => {
    const t = tl.time();
    let n = 0;
    while (n < LIT_AT.length && t >= LIT_AT[n]) n++;
    if (n === lit) return;
    // a shutter per table, only while the scene is on screen, and no burst when a jump or a fling races the scrub
    const steady = st?.isActive && Math.abs(st.getVelocity()) < 2500 && performance.now() - clicked > 250;
    if (lit >= 0 && n > lit && steady) {
      sound.shutter();
      clicked = performance.now();
    }
    lit = n;
    tables.forEach((el) => el.setAttribute("data-lit", String(Number(el.dataset.table) < n)));
  };

  const tl = gsap.timeline({ paused: true, defaults: { ease: "none" }, onUpdate: lightTables });
  // only to() on the proxies: a fromTo()'s internal start-state render fires onUpdate too, which scrambles them
  const spot = (vars: gsap.TweenVars, at: number, duration: number) => tl.to(S, { ...vars, duration, onUpdate: drawSpot }, at);

  // 1 · 0–25: house lights to half; the follow spot irises in on the corner booth, which waits
  tl.to(q(".fp-house"), { opacity: 0, duration: 22, ease: "power1.inOut" }, 0);
  spot({ r: POOL, ease: "power2.inOut" }, 0, 22);
  // 2 · 25–35: the booth's light flickers out; the spot swings across the room and finds Astro by the entry
  tl.to(q(".fp-booth__light"), { keyframes: { opacity: [1, 0.25, 0.8, 0.1, 0.45, 0] }, duration: 5 }, 25);
  tl.to(q(".fp-booth"), { opacity: 0.5, duration: 4 }, 27);
  // the swing arcs out over the room (a quadratic through its middle) instead of sliding along the wall
  const swing = { t: 0 };
  tl.to(swing, {
    t: 1, duration: 6, ease: "power2.inOut",
    onUpdate: () => {
      const t = swing.t, u = 1 - t;
      S.x = u * u * spot0[0] + 2 * u * t * mid[0] + t * t * plan.astro[0];
      S.y = u * u * spot0[1] + 2 * u * t * mid[1] + t * t * plan.astro[1];
      drawSpot();
    },
  }, 28);
  spot({ r: POOL * 0.78, ease: "power2.inOut" }, 28, 6);
  tl.to(q(".fp-astro__bot"), { opacity: 1, duration: 1.5 }, 33)
    .to([q(".fp-astro__eyes"), q(".fp-astro__halo"), q(".fp-astro__tag")], { opacity: 1, duration: 1.5 }, 34);
  // 3 · 35–95: Astro works the room, leg by leg; the path draws in behind it and the spot follows
  tl.to(A, { p: cores.length, duration: cores.length * 10, onUpdate: drawAstro }, 35);
  // 4 · 95–100: every table lit; the spot hands over to a calm glow, the booth stays dark
  tl.to(q(".fp-spot"), { opacity: 0, duration: 5 }, 95).to(q(".fp-wash"), { opacity: 1, duration: 5 }, 95);

  if (!calm) {
    // phones crossfade the stacked captions (overlapping, so the band is never empty); desktop keeps both and dims
    // the unlit one (still AA: 0.6 of --ice ≈ 5.7:1)
    const [corner, floor] = root.querySelectorAll(wide ? ".fp-cap__text" : ".fp-cap");
    tl.to(corner, { opacity: wide ? 0.6 : 0, duration: 4 }, wide ? 26 : 27).to(floor, { opacity: 1, duration: wide ? 6 : 5 }, wide ? 36 : 30);
  }

  drawAstro(false); // a rebuild (breakpoint change) starts from a clean route
  drawSpot();
  if (calm) {
    tl.progress(1); // the finished room, static
    return;
  }
  lightTables();
  st = ScrollTrigger.create({
    // phones pin the room alone (the title has scrolled away above it); desktop pins the text beside the room
    trigger: root.querySelector(wide ? ".fp-frame" : ".fp-pin"),
    start: "top top",
    end: () => `+=${innerHeight * (wide ? 2.5 : 2)}`,
    pin: true,
    anticipatePin: 1,
    scrub: 0.6,
    invalidateOnRefresh: true,
    animation: tl,
    toggleClass: { targets: root, className: "is-live" }, // the booth's standby blink runs only while pinned
  });
  // built after the tier probe, so later than scenes that build at mount: refresh in page order (the pin queues one)
  ScrollTrigger.sort();
}

export default function FloorPlan() {
  const ref = useRef<HTMLElement>(null);
  const ready = useTierReady();
  const calm = useTier() === "calm";

  useEffect(() => {
    const root = ref.current;
    if (!ready || !root) return;
    const mm = gsap.matchMedia();
    mm.add({ wide: "(min-width: 900px)", tall: "(max-width: 899.98px)" }, (c) => build(root, !!c.conditions?.wide, calm));
    void document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => mm.revert();
  }, [ready, calm]);

  return (
    <section ref={ref} id="floor" className="u-section fp" data-cue="dim">
      <div className="fp-frame">
        <header className="fp-head">
          <p className="t-label fp-cue">CUE 02 · HOUSE TO HALF</p>
          <RackTitle as="h2" className="t-display fp-title" lines={[<>Not your <em className="t-serif">typical</em> </>, "photobooth"]} />
        </header>
        <div className="fp-pin">
          <div className="fp-plot">
            <Plot plan={TALL} id="tall" />
            <Plot plan={WIDE} id="wide" />
          </div>
          <div className="fp-caps">
            <div className="fp-cap fp-cap--corner">
              <p className="t-label fp-cap__tag">The corner</p>
              <p className="fp-cap__text">{notTypical.corner}</p>
            </div>
            <div className="fp-cap fp-cap--floor">
              <p className="t-label fp-cap__tag">The floor</p>
              <p className="fp-cap__text">{notTypical.floor}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

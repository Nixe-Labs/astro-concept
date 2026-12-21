// Hero light (full tier only): moving-head beams sweeping through fbm haze, dust motes caught in them, and a
// follow-spot cone. One full-screen triangle, drawn over the footage with mix-blend-mode: screen (hr.css).
import { Mesh, Program, Renderer, Triangle } from "ogl";
import { CUES } from "@/lib/cues";

export interface HeroLights {
  /** Where the follow-spot points: 0–1 across and down the hero. */
  aim(x: number, y: number): void;
  /** Strike the lamps (once, as the footage develops). Nothing is drawn before this. */
  start(): void;
  destroy(): void;
}

const vertex = /* glsl */ `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragment = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float uTime;
uniform vec2 uRes;
uniform vec2 uSpot;   // 0–1 across / down
uniform vec3 uAng;    // beam angles, radians from straight down (+ swings right)
uniform vec4 uOn;     // lamp levels: beam 0, 1, 2, follow-spot
uniform vec3 uA;
uniform vec3 uB;
uniform float uK;     // beam spread (tan of the half angle)
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(13.7, 7.1);
    a *= 0.5;
  }
  return v;
}
// a soft cone of light from o along dir; k widens it with distance, lens is its width at the lamp
float cone(vec2 p, vec2 o, vec2 dir, float k, float lens) {
  vec2 d = p - o;
  float along = dot(d, dir);
  float across = d.x * dir.y - d.y * dir.x;
  float r = across / (max(along, 0.0) * k + lens);
  return (exp(-r * r * 2.2) + 0.55 * exp(-r * r * 16.0)) * step(0.0, along);
}
// god rays: the beam broken into streaks that fan out from the lamp and slowly shift
float rays(vec2 p, vec2 o, vec2 dir, float seed) {
  vec2 d = p - o;
  float a = (d.x * dir.y - d.y * dir.x) / max(dot(d, dir), 0.05);
  return 0.55 + 0.9 * noise(vec2(a * 26.0 + seed, uTime * 0.18 + seed));
}
// sparse specks drifting slowly through a grid of cells, each twinkling on its own clock
float motes(vec2 p, float scale, float seed) {
  vec2 g = p * scale + vec2(uTime * 0.05, uTime * 0.09);
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash(id + seed);
  vec2 off = (vec2(hash(id + seed + 1.7), hash(id + seed + 5.3)) - 0.5) * 0.6
    + 0.16 * vec2(sin(uTime * 0.4 + h * 40.0), cos(uTime * 0.33 + h * 23.0));
  float size = 0.05 + 0.07 * hash(id + seed + 9.1);
  float twinkle = 0.5 + 0.5 * sin(uTime * (0.7 + h * 1.6) + h * 60.0);
  return smoothstep(size, 0.0, length(f - off)) * twinkle * step(0.66, h);
}
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(vUv.x * aspect, vUv.y);

  // haze: two slow fbm layers, so the beams light up drifting banks rather than a flat fog
  float h1 = fbm(p * vec2(1.4, 2.1) + vec2(uTime * 0.025, -uTime * 0.012));
  float h2 = fbm(p * 3.6 + vec2(-uTime * 0.04, uTime * 0.018));
  float haze = 0.22 + 1.25 * smoothstep(0.28, 0.78, h1) * (0.45 + 0.55 * h2);

  // three moving heads just above the top edge
  vec2 o0 = vec2(aspect * 0.12, 1.05);
  vec2 o1 = vec2(aspect * 0.88, 1.05);
  vec2 o2 = vec2(aspect * 0.5, 1.12);
  vec2 d0 = vec2(sin(uAng.x), -cos(uAng.x)), d1 = vec2(sin(uAng.y), -cos(uAng.y)), d2 = vec2(sin(uAng.z), -cos(uAng.z));
  float b0 = cone(p, o0, d0, uK, 0.02) * rays(p, o0, d0, 3.0) * exp(-distance(p, o0) * 0.85) * uOn.x;
  float b1 = cone(p, o1, d1, uK, 0.02) * rays(p, o1, d1, 41.0) * exp(-distance(p, o1) * 0.85) * uOn.y;
  float b2 = cone(p, o2, d2, uK * 0.7, 0.014) * rays(p, o2, d2, 77.0) * exp(-distance(p, o2) * 0.8) * uOn.z;

  // follow-spot: a narrow shaft from a lamp high above, landing in a soft pool on the spot
  vec2 st = vec2(uSpot.x * aspect, 1.0 - uSpot.y);
  vec2 so = vec2(mix(aspect * 0.5, st.x, 0.3), 1.3);
  vec2 sd = normalize(st - so);
  float sl = distance(st, so);
  float shaft = cone(p, so, sd, 0.17 / sl, 0.004) * smoothstep(sl * 1.12, sl * 0.88, dot(p - so, sd));
  vec2 dp = p - st;
  float pool = exp(-dot(dp, dp) * 16.0);
  float spot = (shaft * 0.55 * haze + pool * 0.14) * uOn.w;

  vec3 mid = mix(uA, uB, 0.5);
  vec3 col = (uA * b0 + uB * b1 + mix(mid, vec3(0.9, 0.88, 1.0), 0.35) * b2 * 0.8) * haze * 1.15;
  col += vec3(0.86, 0.84, 1.0) * spot;
  col += mid * 0.05 * haze * smoothstep(0.3, 1.05, p.y) * (uOn.x + uOn.y) * 0.5;
  float m = motes(p, 30.0, 0.0) + 0.75 * motes(p, 52.0, 17.0);
  col += vec3(1.0, 0.97, 0.94) * m * min((b0 + b1 + b2) * 1.4 + shaft * uOn.w, 1.2);

  col = 1.0 - exp(-col * 1.15);
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// smooth 1D value noise, -1..1: the moving heads ease from one random heading to the next
const hash1 = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise1 = (x: number) => {
  const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10);
  return (hash1(i) + (hash1(i + 1) - hash1(i)) * u) * 2 - 1;
};

// the lamps strike left, right, centre, then the follow-spot (seconds after the develop starts)
const STAGGER = [0, 0.32, 0.6, 0.85];
// a discharge lamp striking: two quick flickers, then it settles to full (t: seconds since it was struck)
const strike = (t: number) =>
  t <= 0 ? 0 : t < 0.05 ? 0.75 : t < 0.11 ? 0.06 : t < 0.16 ? 0.5 : Math.min(1, 0.32 + 0.68 * (1 - Math.exp(-(t - 0.16) * 3.4)));

/**
 * Mounts the light into `host` (absolutely filling it). Returns null when WebGL is unavailable, so the caller keeps
 * its CSS beams. `onLost` fires if the GPU drops the context later.
 */
export function createHeroLights(host: HTMLElement, onLost: () => void): HeroLights | null {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  // probe ourselves: OGL logs a console error when WebGL is missing, and the CSS beams are a quiet fallback
  const attrs = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" as const };
  if (!(canvas.getContext("webgl2", attrs) ?? canvas.getContext("webgl", attrs))) return null;

  let renderer: Renderer, program: Program, mesh: Mesh;
  try {
    renderer = new Renderer({ canvas, alpha: false, depth: false, antialias: false, powerPreference: "low-power" });
    const gl = renderer.gl;
    const cue = CUES.indigo;
    program = new Program(gl, {
      vertex,
      fragment,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uRes: { value: [1, 1] },
        uSpot: { value: [0.62, 0.4] },
        uAng: { value: [0.3, -0.3, 0] },
        uOn: { value: [0, 0, 0, 0] },
        uA: { value: rgb(cue.a) },
        uB: { value: rgb(cue.b) },
        uK: { value: 0.14 },
      },
    });
    if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) throw new Error("hero light shader failed");
    mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  } catch {
    return null;
  }
  const gl = renderer.gl;
  const u = program.uniforms;
  host.appendChild(canvas);

  // DPR capped at 1, and the light is soft, so phones draw it at 0.6 scale (desktop 0.75) and let the compositor upscale
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.dpr = Math.min(1, devicePixelRatio) * (w < 900 ? 0.6 : 0.75);
    renderer.setSize(w, h);
    u.uRes.value = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    u.uK.value = h > w ? 0.11 : 0.15;
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  let raf = 0, visible = false, struckAt = -1, dead = false;
  const t0 = performance.now();
  const ang: number[] = u.uAng.value, on: number[] = u.uOn.value; // updated in place (OGL diffs against its copy)
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000;
    u.uTime.value = t;
    ang[0] = 0.3 + 0.3 * noise1(t * 0.14 + 3.1);
    ang[1] = -0.3 + 0.3 * noise1(t * 0.12 + 11.7);
    ang[2] = 0.42 * noise1(t * 0.1 + 23.9);
    const s = (now - struckAt) / 1000;
    for (let i = 0; i < 4; i++) on[i] = strike(s - STAGGER[i]);
    renderer.render({ scene: mesh });
  };
  // draw only once struck, while the hero is on screen and the tab is visible
  const sync = () => {
    const run = visible && struckAt >= 0 && !document.hidden;
    if (run && !raf) raf = requestAnimationFrame(frame);
    if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    sync();
  });
  io.observe(host);
  document.addEventListener("visibilitychange", sync);
  const lost = () => onLost();
  canvas.addEventListener("webglcontextlost", lost);

  return {
    aim(x, y) {
      u.uSpot.value[0] = x;
      u.uSpot.value[1] = y;
    },
    start() {
      if (struckAt < 0) struckAt = performance.now();
      sync();
    },
    destroy() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      raf = 0;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      canvas.removeEventListener("webglcontextlost", lost);
      program.remove();
      mesh.geometry.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}

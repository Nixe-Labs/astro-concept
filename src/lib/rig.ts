// The 3D scene's controls: plain numbers the opening, the scroll story and the pointer write, and the scene reads every
// frame. Not React state, so nothing re-renders while they move.

/** A camera shot: where it stands, what it looks at, and its lens. */
export type Face = "ring" | "happy" | "wink" | "wow";

export interface Shot { x: number; y: number; z: number; tx: number; ty: number; tz: number; fov: number }

export const rig = {
  /** 0 dark → 1 on: eyes, face rim, ear lights */
  power: 0,
  /** the studio lights, 0 (black) → 1 (the white studio); the opening fades them up */
  stage: 0,
  /** the screen's brightness, 0 → 1 */
  screen: 0,
  /** eyes: 0 open → 1 shut */
  blink: 0,
  /** eyes: 0 rings → 1 happy arcs, for a moment (a tap, the flash); over `face` */
  smile: 0,
  /** the eyes' resting expression, set per scene */
  face: "ring" as Face,
  /** 0 → 1: the right arm comes off the screen and waves */
  wave: 0,
  /** 1: Astro grooves on the spot every few seconds (the hero) */
  dance: 0,
  /** 0 → 1: a print slides out of the slot under the screen */
  print: 0,
  /** where the pointer is, -1..1 each way; the head and eyes follow it */
  lookX: 0,
  lookY: 0,
  /** the robot's turn (radians) and glide across the floor, set by the story */
  turn: 0,
  glide: 0,
  /** the camera, written by the opening and the story timelines */
  cam: { x: 0.5, y: 4.55, z: 2.2, tx: 0, ty: 4.5, tz: 0, fov: 30 } as Shot,
  /** where the robot sits on screen, as a fraction of the canvas: >0 pushes it right / up */
  frameX: 0,
  frameY: 0,
  /** how much further back the camera stands than the shot says (tall screens need more room) */
  back: 1,
  /** 0 → 1: the X-ray view (xrayMode.ts): the studio goes dark and Astro turns to a see-through wireframe */
  xray: 0,
};

/** How lit the studio is through the X-ray view's fade (0 → 1): near black (0.06) by halfway, where Astro swaps
 * surfaces (AstroScene's lights, and the stage's words, which change ink as it passes 0.5). */
export const studioLit = (xray: number) => Math.max(0.06, 1 - 1.9 * xray);

/** What the scene actually shows: rig's camera, framing, turn and glide, eased toward each frame (AstroScene writes it). */
export const live = { cam: { ...rig.cam }, frameX: 0, frameY: 0, back: 1, turn: 0, glide: 0, xray: 0, primed: false };

/** Shots, in world units (Astro stands about 5.2 tall, facing +z). A portrait screen stands further back (AstroScene). */
export const SHOTS = {
  /** the opening: head and shoulders, room for the wave */
  face: { x: 0.9, y: 4.45, z: 5.4, tx: 0, ty: 4.15, tz: 0, fov: 30 },
  hero: { x: 0, y: 3.2, z: 12.6, tx: 0, ty: 2.6, tz: 0, fov: 30 },
  roam: { x: 6.8, y: 1.6, z: 9.6, tx: 0, ty: 2.75, tz: 0, fov: 30 },
  snap: { x: 0, y: 4.1, z: 6.3, tx: 0, ty: 3.75, tz: 0, fov: 30 },
  made: { x: -5.6, y: 3.3, z: 8.6, tx: 0, ty: 2.85, tz: 0, fov: 30 },
  print: { x: 1.6, y: 2.4, z: 7, tx: 0, ty: 1.7, tz: 0, fov: 30 },
  /** looking down at the empty floor in front of Astro, where the prints land */
  pile: { x: 0, y: 9, z: 9.5, tx: 0, ty: 0, tz: 6.5, fov: 30 },
} satisfies Record<string, Shot>;

export function setShot(s: Shot) {
  Object.assign(rig.cam, s);
}

/**
 * Where Astro sits on screen: beside the copy on wide screens; on tall ones above it, small in the hero (the copy needs
 * the bottom half) and larger in the story (its copy is short). `story` runs 0 (hero) → 1 (first beat).
 */
export const framing = (portrait: boolean, story = 0) => {
  const t = Math.min(1, Math.max(0, story));
  return portrait ? { frameX: 0, frameY: 0.22 - 0.05 * t, back: 1.85 - 0.43 * t } : { frameX: 0.2, frameY: 0, back: 1 };
};

export const isPortrait = () => innerWidth / innerHeight < 0.9;

/** Astro's roll onto the hero (the opening): its half-width with the arms (world units), its heading while it rolls
 * (radians, toward +x), and the roll's length (s). */
export const ROLL = { half: 0.95, turn: 0.9, duration: 2.2 };

/** Half the hero shot's visible width (world units) at Astro's depth, and its framing, on a w × h canvas. */
const heroView = (w: number, h: number, tall: boolean) => {
  const s = SHOTS.hero, f = framing(tall);
  const depth = Math.hypot(s.x - s.tx, s.y - s.ty, s.z - s.tz) * f.back;
  return { half: depth * Math.tan((s.fov * Math.PI) / 360) * (w / h), frameX: f.frameX };
};

/** Where a world x at Astro's depth lands on the hero shot, in px across a w × h canvas (the camera faces straight
 * down -z there, so x alone decides it). */
export function screenX(worldX: number, w: number, h: number, tall: boolean) {
  const v = heroView(w, h, tall);
  return w * (0.5 + worldX / v.half / 2 + v.frameX);
}

/** The world x at Astro's depth that lands at px (screenX's inverse). */
export function worldXAt(px: number, w: number, h: number, tall: boolean) {
  const v = heroView(w, h, tall);
  return (px / w - 0.5 - v.frameX) * 2 * v.half;
}

/** Lights up and on the hero shot, instantly (no opening, or the opening skipped). */
export function toHero() {
  setShot(SHOTS.hero);
  Object.assign(rig, { power: 1, stage: 1, screen: 1, blink: 0, smile: 0, face: "ring", wave: 0, dance: 1, print: 0, turn: 0, glide: 0 }, framing(isPortrait()));
}

// ---------- the scroll story (Story.tsx) ----------

/**
 * Where the camera and Astro are at each beat (beat k is at s = k: k × Story's STEP screens down the stage; 0 is the hero), the
 * screen's clip and the eyes. The last key, past the four beats, is the floor the prints rain onto.
 */
const KEYS: { shot: Shot; turn: number; glide: number; fx: number; face: Face; clip: number }[] = [
  { shot: SHOTS.hero, turn: 0, glide: 0, fx: 0.2, face: "ring", clip: 0 },
  { shot: SHOTS.roam, turn: -0.5, glide: -0.35, fx: 0.2, face: "wink", clip: 1 },
  { shot: SHOTS.snap, turn: 0, glide: 0, fx: 0.18, face: "wow", clip: 2 },
  { shot: SHOTS.made, turn: 0.42, glide: 0, fx: 0.2, face: "happy", clip: 3 },
  { shot: SHOTS.print, turn: 0, glide: 0, fx: 0.2, face: "happy", clip: 4 },
  { shot: SHOTS.pile, turn: 0, glide: 0, fx: 0, face: "happy", clip: 4 },
];
const PRINT_BEAT = 4;
export const SNAP_AT = 1.94; // s where "It snaps" takes its picture

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The story's pose at s: each key holds for a moment around its beat, then eases to the next. */
export function poseAt(s: number) {
  const i = clamp(Math.floor(s), 0, KEYS.length - 1);
  const a = KEYS[i], b = KEYS[Math.min(i + 1, KEYS.length - 1)];
  const t = smoother(clamp((s - i - 0.12) / 0.76));
  const shot = Object.fromEntries((Object.keys(a.shot) as (keyof Shot)[]).map((k) => [k, mix(a.shot[k], b.shot[k], t)])) as unknown as Shot;
  const near = s - Math.round(s); // the screen dips as it swaps clips, halfway between beats
  const key = KEYS[clamp(Math.round(s), 0, KEYS.length - 1)];
  return {
    shot, turn: mix(a.turn, b.turn, t), glide: mix(a.glide, b.glide, t), fx: mix(a.fx, b.fx, t),
    clip: key.clip, face: key.face,
    screen: 1 - 0.9 * clamp(1 - Math.abs(Math.abs(near) - 0.5) / 0.07),
    // the print slides out as the last beat arrives
    print: smoother(clamp((s - PRINT_BEAT + 0.6) / 0.5)),
  };
}

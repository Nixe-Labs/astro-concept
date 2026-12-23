// Moments' deck of cards: the loose cloud they fly in from, the ring they settle into, and the scroll timing. Plain
// numbers, no three.js, so the shapes are testable; DeckScene turns poses into instance matrices.

/** A card's place: position, rotation (quaternion x, y, z, w) and scale. A card is 1 wide and 1.25 tall at scale 1. */
export interface Pose { p: [number, number, number]; q: [number, number, number, number]; s: number }

/** Euler (XYZ) → quaternion. */
const quat = (x: number, y: number, z: number): Pose["q"] => {
  const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2);
  const s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
  return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3];
};

/** A small seeded generator (mulberry32), so the cloud looks the same on every visit. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Cards scattered through a volume around the ring, tilted every which way. */
function cloud(n: number, tall: boolean): Pose[] {
  const rnd = seeded(11);
  const w = tall ? 2.1 : 4.2, h = tall ? 3.4 : 2.6;
  return Array.from({ length: n }, () => ({
    p: [(rnd() * 2 - 1) * w, (rnd() * 2 - 1) * h, -3 + rnd() * 4.5],
    q: quat((rnd() - 0.5) * 1.1, (rnd() - 0.5) * 1.4, (rnd() - 0.5) * 0.8), s: 0.5 + rnd() * 0.4,
  }));
}

/** A drum of two rows round the y axis, front cards first (slot 0 faces the camera). */
function ring(n: number, tall: boolean): Pose[] {
  const r = tall ? 1.9 : 2.6, per = Math.ceil(n / 2);
  const poses: Pose[] = [];
  for (let k = 0; poses.length < n; k++) {
    // 0, +1, -1, +2, -2 … steps round from the front
    const step = k === 0 ? 0 : Math.ceil(k / 2) * (k % 2 ? 1 : -1);
    const a = (step / per) * Math.PI * 2;
    for (const row of [0.47, -0.47]) {
      if (poses.length === n) break;
      poses.push({ p: [Math.sin(a) * r, row * (tall ? 1.7 : 1.5), Math.cos(a) * r], q: quat(0, a, 0), s: 0.62 });
    }
  }
  return poses;
}

/** Where `n` cards sit in the cloud or in the ring. */
export const layout = (kind: "cloud" | "ring", n: number, tall: boolean): Pose[] => (kind === "cloud" ? cloud(n, tall) : ring(n, tall));

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** How far a section has crossed the screen: 0 as its top meets the bottom, 1 as its bottom meets the top. */
export const travel = (top: number, height: number, vh: number) => clamp((vh - top) / (vh + height));

/** The cards fly from the cloud into the ring over this stretch of travel (whichever way you're scrolling). */
export const arrival = (p: number) => clamp((p - 0.1) / 0.35);

/** The ring's turn (radians): with the scroll as it passes, and a gentle sway that keeps its front facing you. */
export const ringTurn = (p: number, time: number) => (p - 0.5) * 2.4 + Math.sin(time * 0.25) * 0.3;

/** A card's own progress through a move: it leaves `delay` late (0 … 0.35) and still lands with the rest. */
export function flight(t: number, delay: number) {
  const x = clamp((t - delay) / 0.65);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

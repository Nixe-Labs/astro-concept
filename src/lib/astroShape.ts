// Astro's shape in world units (about 5.2 tall, facing +z): what the live robot (Robot.tsx) is built from and what its
// X-ray drawings (xray.ts) are projected from, so the two never disagree.

/** The body's profile (radius, height), turned on a lathe and squashed front to back by BODY_DEPTH. */
export const PROFILE: [number, number][] = [
  [0, 0], [0.82, 0], [0.86, 0.06], [0.84, 0.26], [0.74, 0.9], [0.62, 1.6], [0.57, 2.2], [0.6, 2.8],
  [0.68, 3.2], [0.72, 3.45], [0.66, 3.7], [0.48, 3.86], [0.22, 3.94], [0.001, 3.96],
];
export const BODY_DEPTH = 0.8;

export const HEAD_Y = 4.56;
export const HEAD_R = 0.56;
/** The head sphere is a little wide and short. */
export const HEAD_SCALE: [number, number, number] = [1.07, 0.94, 1];
export const FACE_CAP = 1.02; // radians from the face's centre to its rim
export const EYE = { x: 0.176, y: 0.08, r: 0.082, tube: 0.019 };
/** The ear pods either side of the head (in the head's space; `depth` across, out from the head) and their ring lights. */
export const EAR = { x: 0.53, y: -0.02, z: -0.02, r: 0.17, depth: 0.16, ring: 0.105 };
/** The neck: its centre and height, narrowing up from the body to the head. */
export const NECK = { y: 4.02, h: 0.24, top: 0.15, bottom: 0.18 };
/** The drive base under the body (squashed front to back like it). */
export const BASE = { r: 0.87, h: 0.09 };

/** Shoulder balls, and each arm (a capsule) from the shoulder down to the screen's edge; mirrored in x. */
export const SHOULDER = { x: 0.7, y: 3.42, r: 0.19 };
export const ARM = { from: [0.76, 3.33, 0.04] as const, to: [0.64, 2.38, 0.72] as const, r: 0.125 };

/** The touchscreen the arms hold: centre, tilt about x, bezel and picture sizes. */
export const SCREEN = { y: 2.3, z: 0.8, tilt: -0.08, w: 1.24, h: 2.16, pw: 1.14, ph: 2.03 };

/** The print slot under the screen, and the print that slides out of it. */
export const SLOT_Y = 1.02;
export const SLOT_Z = 0.56;
export const PRINT = { w: 0.5, h: 0.62 };

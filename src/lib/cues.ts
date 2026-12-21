// Lighting cues: each section declares one; the stage-light layer cross-fades to it (spec §6).
// a/b: the two beam colours, floor: the floor glow, beam: beam strength 0–1, theme: the browser-bar colour.
export const CUE_NAMES = [
  "indigo", "dim", "party", "darkroom", "amber", "neon", "work", "electric", "house",
  "wedding", "corporate", "birthday", "gala",
] as const;

export type Cue = (typeof CUE_NAMES)[number];

export interface CueLight { a: string; b: string; floor: string; beam: number; theme: string }

export const CUES: Record<Cue, CueLight> = {
  indigo:    { a: "#3346FF", b: "#7A3CFF", floor: "#1B2BFF", beam: 0.55, theme: "#090A1A" },
  dim:       { a: "#22304F", b: "#141B2E", floor: "#0C1220", beam: 0.18, theme: "#06070A" },
  party:     { a: "#FF2FB9", b: "#7A3CFF", floor: "#B026FF", beam: 0.6, theme: "#13061A" },
  darkroom:  { a: "#FF4A2E", b: "#FFB46B", floor: "#6E1A0E", beam: 0.35, theme: "#150806" },
  amber:     { a: "#FFB46B", b: "#E98A3A", floor: "#6B3A12", beam: 0.42, theme: "#150E07" },
  neon:      { a: "#00C8FF", b: "#0066FF", floor: "#00A3FF", beam: 0.55, theme: "#04101A" },
  work:      { a: "#CFE3FF", b: "#8FB4E8", floor: "#2A3A55", beam: 0.3, theme: "#0B0E14" },
  electric:  { a: "#0066FF", b: "#00C8FF", floor: "#0047CC", beam: 0.6, theme: "#050B1A" },
  house:     { a: "#FFD9A8", b: "#FFB46B", floor: "#5A4632", beam: 0.7, theme: "#1A140E" },
  wedding:   { a: "#E9CFA0", b: "#F4EDE3", floor: "#8A6A3A", beam: 0.45, theme: "#15110B" },
  corporate: { a: "#0066FF", b: "#D7E2EA", floor: "#0A3A99", beam: 0.5, theme: "#060C18" },
  birthday:  { a: "#FF2FB9", b: "#00C8FF", floor: "#7A3CFF", beam: 0.65, theme: "#140616" },
  gala:      { a: "#C9A45C", b: "#F5E6C4", floor: "#4A3A1A", beam: 0.4, theme: "#0F0C07" },
};

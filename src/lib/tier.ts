// Which version of the site a device gets. full: WebGL light, autoplaying clips, animated grain.
// light: CSS beams, still grain, posters with tap-to-play. calm: reduced motion (no countdown, no scrubs, no autoplay).
export type Tier = "full" | "light" | "calm";

export interface TierSignals {
  reducedMotion: boolean;
  saveData: boolean;
  webgl: boolean;
  deviceMemory?: number; // GB, Chromium only
  cores?: number;
  fps?: number; // from a short rAF probe
  override?: string | null; // ?tier= for QA
}

const TIERS: readonly Tier[] = ["full", "light", "calm"];

export function decideTier(s: TierSignals): Tier {
  if (s.override && (TIERS as readonly string[]).includes(s.override)) return s.override as Tier;
  if (s.reducedMotion) return "calm";
  if (s.saveData || !s.webgl) return "light";
  if (s.deviceMemory !== undefined && s.deviceMemory <= 2) return "light";
  if (s.cores !== undefined && s.cores <= 2) return "light";
  if (s.fps !== undefined && s.fps < 45) return "light";
  return "full";
}

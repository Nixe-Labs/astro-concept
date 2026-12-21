// Site-wide state: the lighting cue, the device tier, and what the shell is doing.
import { create } from "zustand";
import { CUES, type Cue } from "./cues.ts";
import type { Tier } from "./tier.ts";

interface StageState {
  cue: Cue;
  /** null until <TierProbe/> has decided; read it through useTier(). */
  tier: Tier | null;
  /** The 3·2·1 opening on home: "playing" while it runs; "done" when it finished or was never going to play. */
  intro: "pending" | "playing" | "done";
  menuOpen: boolean;
}

// null on server and client alike so the first render hydrates cleanly; CSS reads html[data-tier] (set before paint)
// and <TierProbe/> fills this in on mount.
const initialTier = (): Tier | null => null;

// the head script decides before first paint (html[data-intro="1"]); pages without the intro start "done"
const initialIntro = (): StageState["intro"] =>
  typeof document === "undefined" ? "pending" : document.documentElement.dataset.intro === "1" ? "pending" : "done";

export const useStage = create<StageState>(() => ({
  cue: "indigo",
  tier: initialTier(),
  intro: initialIntro(),
  menuOpen: false,
}));

/** The device tier. "light" until the probe has decided, so the first render is always the safe one. */
export const useTier = (): Tier => useStage((s) => s.tier ?? "light");
export const useTierReady = (): boolean => useStage((s) => s.tier !== null);

/** Relight the stage (the CSS registered properties cross-fade) and tint the browser bar. */
export function setCue(cue: Cue) {
  const d = document.documentElement;
  if (d.dataset.cue === cue) return;
  const c = CUES[cue];
  d.dataset.cue = cue;
  d.style.setProperty("--cue-a", c.a);
  d.style.setProperty("--cue-b", c.b);
  d.style.setProperty("--cue-floor", c.floor);
  d.style.setProperty("--cue-beam", String(c.beam));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", c.theme);
  useStage.setState({ cue });
}

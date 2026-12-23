// Site-wide state: the device tier, the home opening, the 3D scene, and what the shell is doing.
import { create } from "zustand";
import type { Tier } from "./tier.ts";

interface StageState {
  /** null until <TierProbe/> has decided; read it through useTier(). */
  tier: Tier | null;
  /** The home opening: "playing" while it runs; "done" when it finished or was never going to play. */
  intro: "pending" | "playing" | "done";
  /** The 3D scene: "ready" once its first frames have drawn. */
  scene: "none" | "loading" | "ready";
  menuOpen: boolean;
  /** The X-ray view (Xray.tsx): the page as an engineering drawing of itself. */
  xray: boolean;
}

// null on server and client alike so the first render hydrates cleanly; CSS reads html[data-tier] (set before paint)
// and <TierProbe/> fills this in on mount.
const initialTier = (): Tier | null => null;

// the head script decides before first paint (html[data-intro="1"]); pages without the intro start "done"
const initialIntro = (): StageState["intro"] =>
  typeof document === "undefined" ? "pending" : document.documentElement.dataset.intro === "1" ? "pending" : "done";

export const useStage = create<StageState>(() => ({
  tier: initialTier(),
  intro: initialIntro(),
  scene: "none",
  menuOpen: false,
  xray: false,
}));

/** The device tier. "light" until the probe has decided, so the first render is always the safe one. */
export const useTier = (): Tier => useStage((s) => s.tier ?? "light");
export const useTierReady = (): boolean => useStage((s) => s.tier !== null);

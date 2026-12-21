"use client";
import { useEffect } from "react";
import { decideTier, type TierSignals } from "@/lib/tier";
import { useStage } from "@/lib/stage";

const hasWebGL = () => {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
};

/** Decides the device tier (spec §3), then confirms "full" with a one-second frame-rate probe once the page settles. */
export default function TierProbe() {
  useEffect(() => {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const signals: TierSignals = {
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      saveData: !!nav.connection?.saveData,
      webgl: hasWebGL(),
      deviceMemory: nav.deviceMemory,
      cores: nav.hardwareConcurrency || undefined,
      override: new URLSearchParams(location.search).get("tier"),
    };
    const apply = (s: TierSignals) => {
      const tier = decideTier(s);
      document.documentElement.dataset.tier = tier;
      useStage.setState({ tier });
      return tier;
    };
    if (apply(signals) !== "full" || signals.override) return;

    let raf = 0, frames = 0, t0 = 0;
    const step = (t: number) => {
      if (document.hidden) return;
      if (!t0) t0 = t;
      frames++;
      if (t - t0 < 1000) raf = requestAnimationFrame(step);
      else apply({ ...signals, fps: (frames * 1000) / (t - t0) });
    };
    const timer = setTimeout(() => (raf = requestAnimationFrame(step)), 2600);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}

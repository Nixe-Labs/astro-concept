"use client";
import "@/styles/st.css";
import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import { asset, clips, printSets } from "@/lib/media";
import { gsap } from "@/lib/motion";
import { live, rig, SHOTS, toHero } from "@/lib/rig";
import { useStage, useTier, useTierReady } from "@/lib/stage";

const AstroScene = dynamic(() => import("@/components/astro/AstroScene"), { ssr: false });

/** What Astro's screen plays: the hero, then one clip per story beat (Story sets screenClip.current). */
const SCREEN = [clips.heroPortrait, clips.mPartyNeon, clips.mScreenSelfie, clips.mWelcomeNames, clips.mPrintInHand].map((c) => asset(c.src));
export const screenClip = { current: 0 };
const PRINT = printSets.wedding.map((c) => asset(c.src));

/** Without the opening, the lights still come up: a short power-on as the camera settles on the hero shot. */
function entrance() {
  toHero();
  Object.assign(rig, { power: 0, stage: 0, screen: 0 });
  rig.cam.z += 3;
  live.primed = false;
  const up = () => {
    rig.cam.z = SHOTS.hero.z;
    gsap.to(rig, { power: 1, duration: 0.5, ease: "none", delay: 0.15 });
    gsap.to(rig, { stage: 1, screen: 1, duration: 1.3, ease: "power2.out", delay: 0.3 });
  };
  if (useStage.getState().scene === "ready") return up();
  const off = useStage.subscribe((s) => s.scene === "ready" && (off(), up()));
  return off;
}

/**
 * The white studio behind the hero and the story: Astro in live 3D on capable devices (tier "full"), a still of the
 * same shot otherwise.
 */
export default function Stage({ children }: { children: ReactNode }) {
  const tierReady = useTierReady();
  const tier = useTier();
  const [mode, setMode] = useState<"3d" | "still" | null>(null);

  // decided when the tier is first known; a device the frame-rate probe later downgrades swaps the scene for the still
  useEffect(() => {
    if (!tierReady || mode === "still") return;
    const m = tier === "full" ? "3d" : "still";
    if (m === mode) return;
    setMode(m);
    useStage.setState({ scene: m === "3d" ? "loading" : "none" });
  }, [tierReady, tier, mode]);

  useEffect(() => {
    screenClip.current = 0;
    const off = document.documentElement.dataset.intro === "1" ? undefined : entrance();
    return () => {
      off?.();
      useStage.setState({ scene: "none" });
    };
  }, []);

  return (
    <div className="st" data-theme="light" data-mode={mode ?? undefined}>
      <div className="st-canvas" aria-hidden>
        {mode === "3d" && (
          <AstroScene
            quality="full" clips={SCREEN} clip={screenClip} print={PRINT} className="st-canvas__gl"
            onReady={() => useStage.setState({ scene: "ready" })}
          />
        )}
        {mode === "still" && (
          <picture>
            <source media="(max-aspect-ratio: 9/10)" srcSet={asset("/media/p/astro-still-tall.webp")} />
            <img className="st-canvas__still" src={asset("/media/p/astro-still.webp")} alt="" />
          </picture>
        )}
      </div>
      <div className="st-content">{children}</div>
    </div>
  );
}

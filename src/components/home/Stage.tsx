"use client";
import "@/styles/st.css";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { asset, clips, printSets } from "@/lib/media";
import { live, studioLit, toHero } from "@/lib/rig";
import { useStage, useTier, useTierReady } from "@/lib/stage";
import { useXray } from "@/lib/xrayMode";

const AstroScene = dynamic(() => import("@/components/astro/AstroScene"), { ssr: false });

/** What Astro's screen plays: the hero, then one clip per story beat (Story sets screenClip.current). */
const SCREEN = [clips.heroPortrait, clips.mPartyNeon, clips.mScreenSelfie, clips.mWelcomeNames, clips.mPrintInHand].map((c) => asset(c.src));
export const screenClip = { current: 0 };
const PRINT = printSets.wedding.map((c) => asset(c.src));

/**
 * The white studio behind the hero and the story: Astro in live 3D on capable devices (tier "full"), a still of the
 * same shot otherwise.
 */
export default function Stage({ children }: { children: ReactNode }) {
  const tierReady = useTierReady();
  const tier = useTier();
  const [mode, setMode] = useState<"3d" | "still" | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const xray = useXray();
  const [ink, setInk] = useState<"dark" | "light">("light");
  // the scene draws only while the stage is (nearly) on screen
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: "10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // decided when the tier is first known; a device the frame-rate probe later downgrades swaps the scene for the still
  useEffect(() => {
    if (!tierReady || mode === "still") return;
    const m = tier === "full" ? "3d" : "still";
    if (m === mode) return;
    setMode(m);
    useStage.setState({ scene: m === "3d" ? "loading" : "none" });
  }, [tierReady, tier, mode]);

  // the X-ray view turns the studio dark: its words change ink as the live studio passes halfway (the still changes at
  // once), never light on a still-bright studio or dark on a still-dark one
  useEffect(() => {
    const want = xray ? "dark" : "light";
    let raf = 0;
    const wait = () => {
      if (mode !== "3d" || !onScreen || (studioLit(live.xray) < 0.5) === xray) setInk(want);
      else raf = requestAnimationFrame(wait);
    };
    wait();
    return () => cancelAnimationFrame(raf);
  }, [xray, mode, onScreen]);
  // the header takes the ink of what's under it
  useEffect(() => {
    const raf = requestAnimationFrame(() => dispatchEvent(new Event("scroll")));
    return () => cancelAnimationFrame(raf);
  }, [ink]);

  useEffect(() => {
    screenClip.current = 0;
    // without the opening, Astro is simply in its spot in the lit studio
    if (document.documentElement.dataset.intro !== "1") {
      toHero();
      live.primed = false;
    }
    return () => useStage.setState({ scene: "none" });
  }, []);

  return (
    <div ref={root} className="st" data-theme={ink} data-mode={mode ?? undefined}>
      <div className="st-canvas" aria-hidden>
        {mode === "3d" && (
          <AstroScene
            quality="full" clips={SCREEN} clip={screenClip} print={PRINT} active={onScreen} className="st-canvas__gl"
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

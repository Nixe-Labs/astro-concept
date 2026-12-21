"use client";
import { useEffect, useState } from "react";
import Intro from "@/components/home/Intro";
import RackTitle from "@/components/ui/RackTitle";
import { asset, clips } from "@/lib/media";
import { useStage } from "@/lib/stage";

/**
 * Dev-only: the opening over a stand-in hero (its poster, developing from overexposed like the real hero will), so the
 * flash reveal can be judged. `?intro=1` forces the intro, `?intro=0` suppresses it.
 */
export default function IntroLab() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const check = () => useStage.getState().intro === "done" && setDone(true);
    check();
    return useStage.subscribe(check);
  }, []);

  return (
    <>
      <Intro />
      <section
        className="u-section"
        data-cue="indigo"
        style={{ height: "100svh", minHeight: 640, display: "grid", alignContent: "end", padding: "0 var(--gutter) 14svh", overflow: "hidden" }}
      >
        <picture>
          <source media="(orientation: landscape)" srcSet={asset(clips.heroSquare.poster)} />
          <img
            src={asset(clips.heroPortrait.poster)}
            alt={clips.heroPortrait.alt}
            style={{
              position: "absolute", inset: 0, zIndex: -1, width: "100%", height: "100%", objectFit: "cover",
              filter: done ? "brightness(0.6)" : "brightness(2.2) contrast(0.55) saturate(0)",
              transition: "filter 1.4s var(--ease-out)",
            }}
          />
        </picture>
        <RackTitle as="h1" className="t-display" play={done} lines={["The future of", "capturing", <em key="m" className="t-serif">moments</em>]} />
      </section>
      <div style={{ height: "80svh" }} />
    </>
  );
}

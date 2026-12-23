"use client";
import { useEffect, useState } from "react";
import CtaButton from "@/components/ui/CtaButton";
import GoogleBadge from "@/components/ui/GoogleBadge";
import RackTitle from "@/components/ui/RackTitle";
import { hero } from "@/lib/content";
import { useStage } from "@/lib/stage";

/** The hero over the stage: Astro stands to the right (above, on phones); the copy rises in as the opening hands over. */
export default function Hero() {
  const done = useStage((s) => s.intro === "done");
  // set after hydration: the server can't know whether the opening plays, so the first client render must match it
  const [shown, setShown] = useState(false);
  useEffect(() => setShown(done), [done]);
  return (
    <section id="top" data-sheet="Cover" className={`st-hero${shown ? " is-in" : ""}`} aria-labelledby="st-hero-t">
      <div className="u-wrap st-hero__wrap">
        <p className="t-label st-hero__kicker st-fade">Roaming robot photo booths · Melbourne</p>
        <RackTitle
          as="h1" id="st-hero-t" className="t-display st-hero__title" play={shown} delay={0.05}
          lines={["The future of", hero.title.replace("The future of ", ""), <em key="m">{hero.accent}.</em>]}
        />
        <p className="t-lead st-hero__sub st-fade">{hero.sub}</p>
        <div className="st-hero__ctas st-fade">
          <CtaButton href="#book">{hero.primaryCta}</CtaButton>
          <CtaButton href="#how" variant="ghost" icon="none">{hero.secondaryCta}</CtaButton>
        </div>
      </div>
      <div className="u-wrap st-hero__foot st-fade">
        <GoogleBadge />
        <span className="t-label st-hero__scroll">Scroll to meet Astro <i aria-hidden /></span>
      </div>
    </section>
  );
}

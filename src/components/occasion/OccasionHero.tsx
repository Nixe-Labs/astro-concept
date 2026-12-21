"use client";
import { Fragment } from "react";
import RackTitle from "@/components/ui/RackTitle";
import CtaButton from "@/components/ui/CtaButton";
import LitFrame from "@/components/ui/LitFrame";
import type { Occasion } from "@/lib/content";
import type { OccasionPageData } from "@/lib/occasion-pages";
import { bookHref } from "@/lib/links";

/**
 * The occasion's opening shot: its line from their copy, the clip in a lit frame that the home row morphs into
 * (same `occ-<slug>` name), and fairy-light bokeh drifting in the dark behind it (CSS only; still on calm).
 */
export default function OccasionHero({ o, label, media, feel }: {
  o: Occasion; label: string; media: OccasionPageData["hero"]["media"]; feel: OccasionPageData["feel"];
}) {
  const { pre, accent, post } = o.heroLine;
  // one line per clause ("Every table, / every dance, / every laugh"); the trailing spaces keep the h1's text whole
  const parts = pre.split(/,\s*/);
  const last = parts.pop();
  const lines = [
    ...parts.map((p) => `${p}, `),
    <Fragment key="last">{last} <em className="t-serif">{accent}</em>{post ? ` ${post}` : ""}</Fragment>,
  ];
  return (
    <section className="u-section op-hero" data-cue={feel.cue} aria-labelledby="op-hero-t">
      <div className="op-hero__bokeh" aria-hidden><i /><i /><i /></div>
      <div className="u-wrap op-hero__wrap">
        <p className="t-label op-label op-hero__label">{label}</p>
        <RackTitle as="h1" id="op-hero-t" className="t-display op-hero__title" lines={lines} delay={0.25} />
        <div className="op-hero__media">
          <LitFrame media={media} vtName={`occ-${o.slug}`} glow={feel.accent} priority />
        </div>
        <div className="op-hero__body">
          <p className="t-label op-hero__sub">{o.subtitle}</p>
          <p className="t-lead op-hero__copy">{o.copy}</p>
          <div className="op-hero__ctas">
            <CtaButton href={bookHref(o.slug)}>{o.bookLabel}</CtaButton>
            <CtaButton href="#night" variant="ghost" icon="none">See the night</CtaButton>
          </div>
        </div>
      </div>
    </section>
  );
}

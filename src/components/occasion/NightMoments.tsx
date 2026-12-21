"use client";
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import RackTitle from "@/components/ui/RackTitle";
import LitFrame from "@/components/ui/LitFrame";
import type { OccasionPageData } from "@/lib/occasion-pages";
import { gsap, ScrollTrigger } from "@/lib/motion";

const pad = (n: number) => String(n).padStart(2, "0");
const calm = () => document.documentElement.dataset.tier === "calm";

/**
 * "The night, as it unfolds" (spec §8.2): the evening's beats on a timeline. The beat crossing the middle of the
 * screen is the one that plays; its dot lights, and every dot before it stays lit. Phones: the line runs down the
 * left. Desktop: it runs down the middle and the beats alternate sides.
 */
export default function NightMoments({ moments }: { moments: OccasionPageData["moments"] }) {
  const root = useRef<HTMLElement>(null);
  const [on, setOn] = useState(-1);

  useEffect(() => {
    const el = root.current!;
    const items = [...el.querySelectorAll<HTMLElement>(".op-moment")];
    // the same middle line the stage relights on: the beat on it is "now". Desktop beats overlap, so the line can
    // cross two: the later one wins; in a gap between beats the last one stays on
    const live = new Set<number>();
    const mid = new IntersectionObserver(
      (es) => {
        for (const e of es) live[e.isIntersecting ? "add" : "delete"](items.indexOf(e.target as HTMLElement));
        if (live.size) setOn(Math.max(...live));
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    // each beat drifts in once (a data attribute: React owns the className)
    const arrive = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        (e.target as HTMLElement).dataset.in = "";
        arrive.unobserve(e.target);
      }),
      { rootMargin: "0px 0px -14% 0px" },
    );
    items.forEach((i) => (mid.observe(i), arrive.observe(i)));
    const ctx = gsap.context(() => {
      if (calm()) return;
      gsap.fromTo(".op-night__fill", { scaleY: 0 }, {
        scaleY: 1, ease: "none",
        scrollTrigger: { trigger: ".op-night__track", start: "top center", end: "bottom center", scrub: 0.6 },
      });
    }, el);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => {
      mid.disconnect();
      arrive.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <section ref={root} id="night" className="u-section op-night" data-cue="amber" aria-labelledby="op-night-t">
      <div className="u-wrap">
        <header className="op-head">
          <p className="t-label op-label">CUE · The night</p>
          <RackTitle id="op-night-t" className="t-display op-title" lines={["The night, ", <Fragment key="l">as it <em className="t-serif">unfolds</em></Fragment>]} />
        </header>
        <div className="op-night__track">
          <span className="op-night__line" aria-hidden><i className="op-night__fill" /></span>
          <ol className="op-night__list">
            {moments.map((m, i) => (
              <li key={m.title} className={`op-moment${i <= on ? " is-past" : ""}${i === on ? " is-on" : ""}`}>
                <span className="op-moment__dot" aria-hidden />
                <div className="op-moment__text">
                  <p className="t-label op-moment__n" aria-hidden>{pad(i + 1)} / {pad(moments.length)}</p>
                  <RackTitle as="h3" className="t-serif op-moment__title" lines={[m.title]} />
                  <p className="op-moment__line op-in" style={{ "--k": 1 } as CSSProperties}>{m.line}</p>
                </div>
                <div className="op-moment__media op-in" style={{ "--k": 2 } as CSSProperties}>
                  {/* only the beat on the middle line plays (full tier); the rest hold their frame */}
                  <LitFrame media={m.media} autoPlay={i === on} sizes="(min-width: 900px) 300px, 64vw" />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

"use client";
import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import RackTitle from "@/components/ui/RackTitle";
import { inclusions, inclusionsLabel, pricingNote } from "@/lib/content";

const pad = (n: number) => String(n).padStart(2, "0");
const words = inclusionsLabel.split(" "); // "Included in / every booking", the last word in the serif

/** "Included in every booking" (spec §8.6), compact: the eleven items tick off down the list, then the pricing line. */
export default function Included() {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = list.current!;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.dataset.in = "";
      io.disconnect();
    }, { rootMargin: "0px 0px -18% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="included" className="u-section op-inc" data-cue="work" aria-labelledby="op-inc-t">
      <div className="u-wrap">
        <header className="op-head">
          <p className="t-label op-label">CUE · Every booking</p>
          <RackTitle id="op-inc-t" className="t-display op-title"
            lines={[`${words.slice(0, -2).join(" ")} `, <Fragment key="l">{words.at(-2)} <em className="t-serif">{words.at(-1)}</em></Fragment>]} />
        </header>
        <ol ref={list} className="op-inc__list">
          {inclusions.map((x, i) => (
            <li key={x} className="op-inc__item" style={{ "--k": i } as CSSProperties}>
              <span className="op-inc__n" aria-hidden>{pad(i + 1)}</span>
              <span className="op-inc__t">{x}</span>
              <svg className="op-inc__tick" viewBox="0 0 24 24" aria-hidden><path pathLength={1} d="M4.5 12.5l5 5L19.5 6.5" /></svg>
            </li>
          ))}
        </ol>
        <p className="op-inc__note t-lead">{pricingNote}</p>
      </div>
    </section>
  );
}

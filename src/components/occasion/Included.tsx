"use client";
import "@/styles/gs.css";
import { useEffect, useRef, type CSSProperties } from "react";
import RackTitle from "@/components/ui/RackTitle";
import { inclusions, inclusionsLabel, inclusionsTitle, pricingNote } from "@/lib/content";

const words = inclusionsTitle.split(" "); // "Everything is taken care / of", the last word light

/** Everything that comes with every booking: the eleven items tick off down two columns, then the pricing line. */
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
    <section id="included" className="u-section gs gs--inc" data-theme="light" aria-labelledby="gs-inc-t">
      <div className="u-wrap gs-inc">
        <header className="ui-head gs-inc__head">
          <p className="t-label">{inclusionsLabel}</p>
          <RackTitle as="h2" id="gs-inc-t" className="t-display ui-head__t"
            lines={[words.slice(0, 2).join(" "), <em key="l">{words.slice(2).join(" ")}.</em>]} />
          <p className="t-lead gs-inc__note">{pricingNote}</p>
        </header>
        <ol ref={list} className="gs-inc__list">
          {inclusions.map((x, i) => (
            <li key={x} className="gs-inc__item" style={{ "--k": i } as CSSProperties}>
              <svg className="gs-inc__tick" viewBox="0 0 24 24" aria-hidden><path pathLength={1} d="M4.5 12.5l5 5L19.5 6.5" /></svg>
              <span>{x}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

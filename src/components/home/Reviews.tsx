"use client";
import "@/styles/rv.css";
import { useEffect, useRef, useState } from "react";
import GoogleBadge from "@/components/ui/GoogleBadge";
import RackTitle from "@/components/ui/RackTitle";
import { ArrowRight } from "@/components/ui/icons";
import { reviews as all, reviewsTitle, type Review } from "@/lib/content";
import { asset, reviewPhotos } from "@/lib/media";
import NumLabel from "@/components/ui/NumLabel";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * One review at a time, set large in the serif beside a still from that kind of night. Arrows, the arrow keys or a
 * swipe step through (wrapping). Every quote is in the page; the shown one is a live region, so a screen reader hears
 * the change.
 */
export default function Reviews({ reviews = all, id = "reviews", title = reviewsTitle, num }: { reviews?: Review[]; id?: string; title?: string; num?: string }) {
  const [i, setI] = useState(0);
  const touch = useRef<number | null>(null);
  const n = reviews.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const [head, ...rest] = title.split(" ");

  useEffect(() => setI(0), [reviews]);

  return (
    <section id={id} data-sheet="Reviews" className="u-section rv" data-theme="light" aria-labelledby={`${id}-t`}>
      <div className="u-wrap">
        <NumLabel n={num}>Reviews</NumLabel>
        <header className="ui-head ui-head--split">
          <div>
            <RackTitle as="h2" id={`${id}-t`} className="t-display ui-head__t" lines={[`${head} ${rest.slice(0, -1).join(" ")}`, <em key="s">{rest.at(-1)}.</em>]} />
          </div>
          <GoogleBadge className="ui-head__aside" />
        </header>

        <div
          className="rv-stage" role="group" aria-roledescription="carousel" aria-label={title}
          onKeyDown={(e) => (e.key === "ArrowRight" ? go(1) : e.key === "ArrowLeft" ? go(-1) : null)}
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
        >
          <div className="rv-photo">
            {reviews.map((x, k) => {
              const p = reviewPhotos[all.indexOf(x)] ?? reviewPhotos[0];
              return <img key={x.name} className={k === i ? "is-on" : ""} src={asset(p.src)} alt={k === i ? p.alt : ""} width={p.w} height={p.h} loading="lazy" decoding="async" />;
            })}
          </div>
          <div className="rv-quotes" aria-live="polite">
            {reviews.map((x, k) => (
              <figure key={x.name} className="rv-quote" hidden={k !== i}>
                <blockquote className="rv-quote__text t-display">
                  {x.quote.split(/\n+/).map((para, j, all) => <p key={j}>{j === 0 ? "“" : ""}{para}{j === all.length - 1 ? "”" : ""}</p>)}
                </blockquote>
                <figcaption className="rv-quote__who">
                  <span className="rv-quote__name">{x.name}</span>
                  <span className="t-label">{x.context}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="rv-nav">
            <span className="rv-nav__count t-label" aria-hidden>{pad(i + 1)} / {pad(n)}</span>
            <button type="button" className="rv-nav__b rv-nav__b--prev" aria-label="Previous review" onClick={() => go(-1)}><ArrowRight size={18} /></button>
            <button type="button" className="rv-nav__b" aria-label="Next review" onClick={() => go(1)}><ArrowRight size={18} /></button>
          </div>
        </div>
      </div>
    </section>
  );
}

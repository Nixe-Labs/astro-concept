"use client";
import "@/styles/oc.css";
import { useEffect, useRef, useState } from "react";
import LazyVideo from "@/components/ui/LazyVideo";
import RackTitle from "@/components/ui/RackTitle";
import SmartLink from "@/components/ui/SmartLink";
import { ArrowUpRight } from "@/components/ui/icons";
import { occasions } from "@/lib/content";
import { asset } from "@/lib/media";
import { OCCASION_CLIP } from "@/lib/occasion-pages";
import { occasionHref } from "@/lib/links";
import { gsap, isFinePointer } from "@/lib/motion";

/**
 * The four occasions as a billing list in the serif. On a mouse, the row you're on plays its clip in a frame that
 * trails the pointer and the others step back; phones show a still beside each row.
 */
export default function Occasions() {
  const root = useRef<HTMLElement>(null);
  const float = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState<number | null>(null);

  useEffect(() => {
    const el = root.current, f = float.current;
    if (!el || !f || !isFinePointer()) return;
    const xTo = gsap.quickTo(f, "x", { duration: 0.8, ease: "power3" });
    const yTo = gsap.quickTo(f, "y", { duration: 0.8, ease: "power3" });
    const rTo = gsap.quickTo(f, "rotation", { duration: 0.9, ease: "power3" });
    let lx = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      xTo(e.clientX - r.left);
      yTo(e.clientY - r.top);
      rTo(Math.max(-8, Math.min(8, (e.clientX - lx) * 0.4)));
      lx = e.clientX;
    };
    el.addEventListener("pointermove", move);
    return () => el.removeEventListener("pointermove", move);
  }, []);

  return (
    <section ref={root} id="occasions" className="u-section oc" data-theme="light" aria-labelledby="oc-t">
      <div className="u-wrap">
        <header className="ui-head">
          <p className="t-label">Occasions</p>
          <RackTitle as="h2" id="oc-t" className="t-display ui-head__t" lines={["Perfect for every", <em key="o">occasion.</em>]} />
        </header>
        <ul className={`oc-list${on !== null ? " is-hovering" : ""}`} onPointerLeave={() => setOn(null)}>
          {occasions.map((o, i) => (
            <li key={o.slug} className={`oc-item${on === i ? " is-on" : ""}`}>
              <SmartLink
                href={occasionHref(o)} className="oc-row" data-cursor="link"
                onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}
              >
                <span className="oc-row__n t-label" aria-hidden>{o.n}</span>
                <span className="oc-row__main">
                  <span className="oc-row__t t-display">{o.title}</span>
                  <span className="oc-row__s">{o.subtitle}</span>
                </span>
                <span className="oc-row__copy">{o.copy}</span>
                <img className="oc-row__thumb" src={asset(OCCASION_CLIP[o.slug].poster)} alt="" width={540} height={960} loading="lazy" decoding="async" />
                <span className="oc-row__go">{o.live ? "View" : "Book"}<ArrowUpRight /></span>
              </SmartLink>
            </li>
          ))}
        </ul>
      </div>
      <div ref={float} className={`oc-float${on !== null ? " is-on" : ""}`} aria-hidden>
        {occasions.map((o, i) => (
          <div key={o.slug} className={`oc-float__clip${on === i ? " is-on" : ""}`}>
            <LazyVideo asset={OCCASION_CLIP[o.slug]} autoPlay={on === i} />
          </div>
        ))}
      </div>
    </section>
  );
}

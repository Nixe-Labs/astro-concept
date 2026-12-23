"use client";
import "@/styles/oc.css";
import { useState } from "react";
import RackTitle from "@/components/ui/RackTitle";
import SmartLink from "@/components/ui/SmartLink";
import { ArrowUpRight } from "@/components/ui/icons";
import { occasions } from "@/lib/content";
import { asset } from "@/lib/media";
import { OCCASION_CLIP } from "@/lib/occasion-pages";
import { occasionHref } from "@/lib/links";
import NumLabel from "@/components/ui/NumLabel";

/**
 * The four occasions as a billing list. The row you're on goes dark and its arrow slides while the others step back;
 * nothing plays over the names. Phones show a still beside each row.
 */
export default function Occasions() {
  const [on, setOn] = useState<number | null>(null);

  return (
    <section id="occasions" data-sheet="Occasions" className="u-section oc" data-theme="light" aria-labelledby="oc-t">
      <div className="u-wrap">
        <header className="ui-head">
          <NumLabel n="01">Occasions</NumLabel>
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
    </section>
  );
}

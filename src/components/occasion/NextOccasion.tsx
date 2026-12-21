import { Fragment, type CSSProperties } from "react";
import RackTitle from "@/components/ui/RackTitle";
import SmartLink from "@/components/ui/SmartLink";
import { ArrowRight, ArrowUpRight } from "@/components/ui/icons";
import { occasions, occasionsTitle, type OccasionSlug } from "@/lib/content";
import { CUES } from "@/lib/cues";
import { occasionHref } from "@/lib/links";

const w = occasionsTitle.split(" "); // "Perfect for / every occasion", the last word in the serif

/** The other nights, as a compact billing block (spec §8.8): a published page irises in, the rest go to booking. */
export default function NextOccasion({ slug }: { slug: OccasionSlug }) {
  return (
    <section className="u-section op-next" data-cue="dim" aria-labelledby="op-next-t">
      <div className="u-wrap">
        <header className="op-head">
          <p className="t-label op-label">CUE · Up next</p>
          <RackTitle id="op-next-t" className="t-display op-title"
            lines={[`${w.slice(0, -2).join(" ")} `, <Fragment key="l">{w.at(-2)} <em className="t-serif">{w.at(-1)}</em></Fragment>]} />
        </header>
        <ul className="op-next__list">
          {occasions.filter((x) => x.slug !== slug).map((x) => (
            <li key={x.slug} style={{ "--oc": CUES[x.cue].a } as CSSProperties}>
              <SmartLink href={occasionHref(x)} className="op-next__row" data-cursor="link">
                <span className="op-next__n" aria-hidden>{x.n}</span>
                <span className="op-next__t t-display">{x.title}</span>
                <span className="op-next__s t-label">{x.subtitle}</span>
                <span className="op-next__go t-label">{x.live ? "View" : "Book"}<ArrowUpRight /></span>
              </SmartLink>
            </li>
          ))}
        </ul>
        <SmartLink href="/#occasions" className="op-next__all t-label" data-cursor="link">
          All occasions <ArrowRight size={14} />
        </SmartLink>
      </div>
    </section>
  );
}

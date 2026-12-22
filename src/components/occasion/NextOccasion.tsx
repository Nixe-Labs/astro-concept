import "@/styles/oc.css";
import RackTitle from "@/components/ui/RackTitle";
import SmartLink from "@/components/ui/SmartLink";
import { ArrowUpRight } from "@/components/ui/icons";
import { occasions, type OccasionSlug } from "@/lib/content";
import { asset } from "@/lib/media";
import { occasionHref } from "@/lib/links";
import { OCCASION_CLIP } from "@/lib/occasion-pages";

/** The other occasions, as the home page's billing list: a published page opens, the rest go to booking. */
export default function NextOccasion({ slug }: { slug: OccasionSlug }) {
  return (
    <section className="u-section oc oc--next" data-theme="light" aria-labelledby="op-next-t">
      <div className="u-wrap">
        <header className="ui-head">
          <p className="t-label">Up next</p>
          <RackTitle id="op-next-t" className="t-display ui-head__t" lines={["Perfect for every", <em key="o">occasion.</em>]} />
        </header>
        <ul className="oc-list">
          {occasions.filter((x) => x.slug !== slug).map((x) => (
            <li key={x.slug} className="oc-item">
              <SmartLink href={occasionHref(x)} className="oc-row" data-cursor="link">
                <span className="oc-row__n t-label" aria-hidden>{x.n}</span>
                <span className="oc-row__main">
                  <span className="oc-row__t t-display">{x.title}</span>
                  <span className="oc-row__s">{x.subtitle}</span>
                </span>
                <span className="oc-row__copy">{x.copy}</span>
                <img className="oc-row__thumb" src={asset(OCCASION_CLIP[x.slug].poster)} alt="" width={540} height={960} loading="lazy" decoding="async" />
                <span className="oc-row__go">{x.live ? "View" : "Book"}<ArrowUpRight /></span>
              </SmartLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

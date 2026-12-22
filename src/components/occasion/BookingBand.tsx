import RackTitle from "@/components/ui/RackTitle";
import CtaButton from "@/components/ui/CtaButton";
import { book, site, type Occasion } from "@/lib/content";
import { bookHref } from "@/lib/links";

const w = book.title.split(" ");
const TITLE = [w.slice(0, -1).join(" "), <em key="u">{w.at(-1)}</em>];

/**
 * Lights down to close: the booking line big, the occasion's own CTA into the home form with its type preselected,
 * and their phone and email. `#book` also tells the floating pill to step aside.
 */
export default function BookingBand({ o }: { o: Occasion }) {
  return (
    <section id="book" className="u-section op-band" data-theme="dark" aria-labelledby="op-band-t">
      <div className="u-wrap op-band__wrap">
        <p className="t-label">Book Astro</p>
        <RackTitle id="op-band-t" className="t-display op-band__title" lines={TITLE} />
        <p className="t-lead op-band__sub">{book.sub}</p>
        <div className="op-band__cta">
          <CtaButton href={bookHref(o.slug)}>{o.bookLabel}</CtaButton>
        </div>
        <ul className="op-band__reach" aria-label={book.reachOut}>
          <li><a href={site.phoneHref} data-cursor="link">{site.phone}</a></li>
          <li><a href={`mailto:${site.email}`} data-cursor="link">{site.email}</a></li>
        </ul>
      </div>
    </section>
  );
}

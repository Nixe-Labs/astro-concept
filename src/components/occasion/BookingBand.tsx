import RackTitle from "@/components/ui/RackTitle";
import CtaButton from "@/components/ui/CtaButton";
import { Mail, Phone } from "@/components/ui/icons";
import { book, site, ticker, type Occasion } from "@/lib/content";
import { bookHref } from "@/lib/links";

// "Ready to make / your event / unforgettable?", the last word in the serif
const w = book.title.split(" ");
const TITLE = [`${w.slice(0, 3).join(" ")} `, `${w.slice(3, -1).join(" ")} `, <em key="u" className="t-serif">{w.at(-1)}</em>];

/**
 * The closing band (spec §8.7): the room goes electric blue, the booking line big, the occasion's own CTA into the
 * form with its type preselected, and their phone and email. `#book` also tells the floating pill to step aside.
 */
export default function BookingBand({ o }: { o: Occasion }) {
  return (
    <section id="book" className="u-section op-band" data-cue="electric" aria-labelledby="op-band-t">
      <div className="u-wrap op-band__wrap">
        <p className="t-label op-band__tick"><i aria-hidden />{ticker.text}</p>
        <RackTitle id="op-band-t" className="t-display op-band__title" lines={TITLE} />
        <p className="t-lead op-band__sub">{book.sub}</p>
        <div className="op-band__cta">
          <CtaButton href={bookHref(o.slug)}>{o.bookLabel}</CtaButton>
        </div>
        <ul className="op-band__reach" aria-label={book.reachOut}>
          <li><a href={site.phoneHref} data-cursor="link"><Phone size={16} />{site.phone}</a></li>
          <li><a href={`mailto:${site.email}`} data-cursor="link"><Mail size={16} />{site.email}</a></li>
        </ul>
      </div>
    </section>
  );
}

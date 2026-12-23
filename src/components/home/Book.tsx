"use client";
import "@/styles/bk.css";
import { Suspense, useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "next/navigation";
import CtaButton from "@/components/ui/CtaButton";
import RackTitle from "@/components/ui/RackTitle";
import { book, site } from "@/lib/content";
import { flash } from "@/lib/flash";
import { localToday, typeFromQuery, validateEnquiry, type EnquiryErrors, type EnquiryValues, type EventType } from "@/lib/form";
import { sound } from "@/lib/sound";
import NumLabel from "@/components/ui/NumLabel";
import XrayAstro from "@/components/ui/XrayAstro";

type Key = keyof EnquiryValues;

const EMPTY: EnquiryValues = { firstName: "", lastName: "", email: "", phone: "", date: "", eventType: "", budget: "", message: "" };
/** Field order, for focusing the first one that needs fixing. */
const ORDER: Key[] = ["firstName", "lastName", "email", "phone", "date", "eventType", "budget"];
const TEXT = [
  { k: "firstName", label: "First name", type: "text", ac: "given-name" },
  { k: "lastName", label: "Last name", type: "text", ac: "family-name" },
  { k: "email", label: "Email", type: "email", ac: "email" },
  { k: "phone", label: "Phone", type: "tel", ac: "tel" },
] as const;

/** `book.title` on two lines, the last word light: "Ready to make your event / *unforgettable?*". */
const TITLE = (() => {
  const w = book.title.split(" ");
  return [w.slice(0, -1).join(" "), <em key="e">{w.at(-1)}</em>];
})();

/** `?type=` on the booking link (occasion pages and the nav send `/?type=wedding#book`), including same-page hops. */
function TypeParam({ onType }: { onType: (t: EventType) => void }) {
  const q = useSearchParams().get("type");
  useEffect(() => {
    const t = typeFromQuery(q);
    if (t) onType(t);
  }, [q, onType]);
  return null;
}

/**
 * Lights down for the booking: the enquiry form, checked by validateEnquiry. Sending fires the flash and the form
 * becomes "You're on the list". Nothing is ever sent anywhere (a concept: no action, no fetch).
 */
export default function Book() {
  const uid = useId();
  const id = (k: string) => `${uid}${k}`;
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [tried, setTried] = useState(false); // after the first send, fields re-check as they're left
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<EnquiryValues | null>(null);
  const [said, setSaid] = useState(""); // the live region: an error found as a field is left
  // set after mount: a static build must not bake its own date into `min`; until then the form can't be sent at all
  const [today, setToday] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const sentTitle = useRef<HTMLHeadingElement>(null);
  const busy = useRef(false);
  const preset = useRef<EventType | "">("");
  const heard = useRef<string | undefined>(undefined); // the error a field had (read out as its description) when it was entered

  useEffect(() => {
    setToday(localToday());
    // hydration leaves anything typed before it in the DOM but not in state (the next render would wipe it): adopt it
    const typed = [...new FormData(form.current!)].filter(([, x]) => x !== "");
    if (typed.length) setV((x) => ({ ...x, ...(Object.fromEntries(typed) as Partial<EnquiryValues>) }));
  }, []);

  const onType = useCallback((t: EventType) => {
    preset.current = t;
    setV((x) => ({ ...x, eventType: t }));
    setErrors((e) => ({ ...e, eventType: undefined }));
  }, []);

  const change = (k: Key, val: string) => {
    const next = { ...v, [k]: val };
    setV(next);
    if (errors[k]) setErrors((e) => ({ ...e, [k]: validateEnquiry(next, localToday())[k] }));
  };
  const leave = (k: Key) => {
    if (!tried) return;
    const err = validateEnquiry(v, localToday())[k];
    setErrors((e) => ({ ...e, [k]: err }));
    // a description is only read as its field is entered, so an error not heard then is announced; the nbsp re-arms a repeat
    if (err && err !== heard.current) setSaid((s) => (s === err ? `${err} ` : err));
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // no action, no fetch: the concept never sends anything
    if (busy.current) return;
    const errs = validateEnquiry(v, localToday());
    const first = ORDER.find((k) => errs[k]);
    if (first) {
      flushSync(() => {
        setErrors(errs);
        setTried(true);
      });
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    busy.current = true;
    setSending(true);
    await flash({ streak: true }); // at the peak, the form becomes the confirmation
    flushSync(() => setSent(v));
    sentTitle.current?.focus({ preventScroll: true });
  };

  const reset = () => {
    busy.current = false;
    flushSync(() => {
      setSent(null);
      setSending(false);
      setV({ ...EMPTY, eventType: preset.current });
      setErrors({});
      setTried(false);
      setSaid("");
    });
    form.current?.querySelector<HTMLElement>('[name="firstName"]')?.focus();
  };

  const req = <b className="bk-req" aria-hidden> *</b>;
  const chips = (k: "eventType" | "budget", label: string, options: readonly string[], required: boolean) => (
    <fieldset className={`bk-field bk-field--${k}`} role="radiogroup" aria-labelledby={id(`${k}l`)}
      aria-required={required || undefined} aria-invalid={!!errors[k]}>
      <legend className="bk-label" id={id(`${k}l`)}>{label}{required && req}</legend>
      <div className="bk-chips">
        {options.map((o) => (
          <label key={o} className="bk-chip">
            <input type="radio" name={k} value={o} checked={v[k] === o} aria-describedby={id(`${k}e`)}
              onChange={() => {
                change(k, o);
                sound.tick();
              }}
              onBlur={() => leave(k)} />
            <span>{o}</span>
          </label>
        ))}
      </div>
      <p className="bk-err" id={id(`${k}e`)}>{errors[k]}</p>
    </fieldset>
  );

  return (
    <section id="book" data-sheet="Book" className="u-section bk" data-theme="dark" aria-labelledby={id("t")}>
      <Suspense fallback={null}>
        <TypeParam onType={onType} />
      </Suspense>
      <div className="u-wrap bk__wrap">
        <div className="bk__head">
          <NumLabel n="06">Book Astro</NumLabel>
          <RackTitle as="h2" id={id("t")} className="t-display bk__title" lines={TITLE} />
          <p className="t-lead bk__sub">{book.sub}</p>
          <XrayAstro view="three-quarter" className="bk__astro" />
          <div className="bk-reach">
            <h3 className="t-label">{book.reachOut}</h3>
            <a href={`mailto:${site.email}`} data-cursor="link">{site.email}</a>
            <a href={site.phoneHref} data-cursor="link">{site.phone}</a>
            <span>{site.location}</span>
          </div>
        </div>

        <div className="bk__panel">
          {sent ? (
            <div className="bk-sent">
              <h3 ref={sentTitle} tabIndex={-1} className="t-display bk-sent__title">
                {book.sent.title}, <em>{sent.firstName.trim()}.</em>
              </h3>
              <p className="t-lead">{book.sent.copy}</p>
              <dl className="bk-sent__meta">
                <div><dt className="t-label">Date</dt><dd>{new Date(`${sent.date}T00:00`).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</dd></div>
                <div><dt className="t-label">Event</dt><dd>{sent.eventType}</dd></div>
              </dl>
              <p className="bk-sent__note">{book.sent.preview}</p>
              <CtaButton variant="ghost" size="sm" icon="none" onClick={reset}>Send another enquiry</CtaButton>
            </div>
          ) : (
            <form ref={form} className="bk-form" noValidate onSubmit={submit} aria-labelledby={id("t")}
              onFocus={(e) => (heard.current = errors[e.target.name as Key])}>
              {TEXT.map((f) => (
                <div key={f.k} className={`bk-field bk-field--${f.k}`}>
                  <label className="bk-label" htmlFor={id(f.k)}>{f.label}{req}</label>
                  <input id={id(f.k)} name={f.k} className="bk-in" type={f.type} autoComplete={f.ac} autoCorrect="off"
                    spellCheck={false} aria-required="true" aria-invalid={!!errors[f.k]} aria-describedby={id(`${f.k}e`)}
                    value={v[f.k]} onChange={(e) => change(f.k, e.target.value)} onBlur={() => leave(f.k)} />
                  <p className="bk-err" id={id(`${f.k}e`)}>{errors[f.k]}</p>
                </div>
              ))}
              <div className="bk-field bk-field--date" data-empty={v.date ? undefined : ""}>
                <label className="bk-label" htmlFor={id("date")}>Event date{req}</label>
                <input id={id("date")} name="date" className="bk-in bk-in--date" type="date" min={today || undefined}
                  aria-required="true" aria-invalid={!!errors.date} aria-describedby={id("datee")}
                  value={v.date} onChange={(e) => change("date", e.target.value)} onBlur={() => leave("date")} />
                <p className="bk-err" id={id("datee")}>{errors.date}</p>
              </div>
              {chips("eventType", "Event type", book.eventTypes, true)}
              {chips("budget", "Budget", book.budgets, false)}
              <div className="bk-field bk-field--message">
                <label className="bk-label" htmlFor={id("message")}>Message</label>
                <textarea id={id("message")} name="message" className="bk-in bk-in--area" rows={3}
                  placeholder={book.messagePlaceholder} value={v.message} onChange={(e) => change("message", e.target.value)} />
              </div>
              <div className="bk-send">
                <CtaButton type="submit" disabled={!today || sending}>{book.submit}</CtaButton>
                <p className="bk-send__note">Concept preview: nothing is sent anywhere.</p>
              </div>
              <p className="u-sr" aria-live="polite">{said}</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

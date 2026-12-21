"use client";
import "@/styles/tk.css";
import { Suspense, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "next/navigation";
import CtaButton from "@/components/ui/CtaButton";
import Logo from "@/components/ui/Logo";
import RackTitle from "@/components/ui/RackTitle";
import { Mail, Phone, Pin } from "@/components/ui/icons";
import { book, site } from "@/lib/content";
import { flash } from "@/lib/flash";
import { localToday, typeFromQuery, validateEnquiry, type EnquiryErrors, type EnquiryValues, type EventType } from "@/lib/form";
import { gsap, isFinePointer, ScrollTrigger } from "@/lib/motion";
import { getLenis } from "@/lib/scroll";
import { sound } from "@/lib/sound";
import { useTier } from "@/lib/stage";

type Key = keyof EnquiryValues;
type Side = "top" | "bottom" | "left" | "right";

const EMPTY: EnquiryValues = { firstName: "", lastName: "", email: "", phone: "", date: "", eventType: "", budget: "", message: "" };
/** Field order, for focusing the first one that needs fixing. */
const ORDER: Key[] = ["firstName", "lastName", "email", "phone", "date", "eventType", "budget"];
const TEXT = [
  { k: "firstName", label: "First name", type: "text", ac: "given-name" },
  { k: "lastName", label: "Last name", type: "text", ac: "family-name" },
  { k: "email", label: "Email", type: "email", ac: "email" },
  { k: "phone", label: "Phone", type: "tel", ac: "tel" },
] as const;

const WD = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MO = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
/** "2027-03-13" → "SAT 13 MAR 2027", in the visitor's own calendar. */
function ticketDate(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return `${WD[new Date(y, m - 1, day).getDay()]} ${String(day).padStart(2, "0")} ${MO[m - 1]} ${y}`;
}

/**
 * A barcode hashed from a seed (bars and gaps 1–4 units wide), so the stub re-prints when the date or type changes.
 * Returns one transform per bar: placed and sized by transform alone, so the re-print animates without layout.
 */
function bars(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const w = Array.from({ length: 58 }, () => (((h = Math.imul(h ^ (h >>> 15), 2246822507)) >>> 0) % 4) + 1);
  const sum = w.reduce((a, b) => a + b);
  let at = 0;
  return w.flatMap((x, i) => {
    const left = at;
    at += x;
    return i % 2 ? [] : [`translateX(${((left / sum) * 100).toFixed(2)}%) scaleX(${(x / sum).toFixed(4)})`];
  });
}

/** `book.title` on two lines, the last word in serif: "Ready to make / your event *unforgettable?*". */
const TITLE = (() => {
  const w = book.title.split(" "), half = Math.ceil(w.length / 2);
  return [w.slice(0, half).join(" "), <span key="e">{w.slice(half, -1).join(" ")} <em className="t-serif">{w.at(-1)}</em></span>];
})();

/** Scroll to y: instantly (while the flash hides it) or smoothly; through Lenis where it runs. */
function jump(y: number, now: boolean) {
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(y, now ? { immediate: true } : { duration: 1.1 });
  else scrollTo({ top: y, behavior: now ? "instant" : "smooth" });
}

/** clip-path for a piece torn along one side: the edge wanders up to 3px into the paper. */
function tornEdge(side: Side) {
  const edge = Array.from({ length: 41 }, (_, i) => {
    const t = `${i * 2.5}%`, d = `${(Math.random() * 3).toFixed(1)}px`;
    return side === "top" ? `${t} ${d}` : side === "bottom" ? `${t} calc(100% - ${d})` : side === "left" ? `${d} ${t}` : `calc(100% - ${d}) ${t}`;
  });
  const back = { top: ["100% 100%", "0 100%"], bottom: ["100% 0", "0 0"], left: ["100% 100%", "100% 0"], right: ["0 100%", "0 0"] }[side];
  return `polygon(${[...edge, ...back].join(", ")})`;
}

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
 * Scene 10 (spec §7.10): the enquiry form as an event ticket. Sending it fires the flash, the stub tears off along the
 * perforation and the ticket reads "You're on the list". Nothing is ever sent anywhere.
 */
export default function BookTicket() {
  const uid = useId();
  const id = (k: string) => `${uid}${k}`;
  const tier = useTier();
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [tried, setTried] = useState(false); // after the first send, fields re-check as they're left
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<EnquiryValues | null>(null);
  const [torn, setTorn] = useState(false); // the stub has fallen: its slot closes (phones), the body re-centres (desktop)
  const [said, setSaid] = useState(""); // the live region: an error found as a field is left
  // set after mount: a static build must not bake its own date into `min`; until then the form can't be sent at all
  const [today, setToday] = useState("");

  const root = useRef<HTMLElement>(null);
  const ticket = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const stub = useRef<HTMLDivElement>(null);
  const foil = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const sentTitle = useRef<HTMLHeadingElement>(null);
  const busy = useRef(false);
  const preset = useRef<EventType | "">("");
  const fx = useRef<gsap.Context | null>(null); // the tear and the stub's return, reverted together
  const heard = useRef<string | undefined>(undefined); // the error a field had (read out as its description) when it was entered

  useEffect(() => {
    setToday(localToday());
    // hydration leaves anything typed before it in the DOM but not in state (the next render would wipe it): adopt it
    const typed = [...new FormData(form.current!)].filter(([, x]) => x !== "");
    if (typed.length) setV((x) => ({ ...x, ...(Object.fromEntries(typed) as Partial<EnquiryValues>) }));
    const ctx = (fx.current = gsap.context(() => {}, root));
    return () => ctx.revert();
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
    if (err && err !== heard.current) setSaid((s) => (s === err ? `${err}\u00a0` : err));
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
    await flash({ streak: true });
    setSent(v);
  };

  // At the flash's peak the ticket becomes the confirmation; the stub then tears off as the white decays.
  useLayoutEffect(() => {
    if (!sent) return;
    const calm = document.documentElement.dataset.tier === "calm";
    const desk = matchMedia("(min-width: 900px)").matches;
    const r = ticket.current!.getBoundingClientRect();
    let top = Math.max(112, (innerHeight - r.height) / 2); // where the ticket lands: centred, or clear of the ticker + nav
    // phones: the tear is the moment, so the perforation lands no lower than 70% down the visible screen, even if
    // that tucks the title under the header until the stub has gone
    if (!desk && !calm) top = Math.min(top, innerHeight * 0.7 - body.current!.offsetHeight);
    jump(scrollY + r.top - top, true);
    const y = scrollY;
    sentTitle.current?.focus({ preventScroll: true });
    if (calm) return; // calm: tk.css fades the stub away instead
    fx.current?.add(() => {
      gsap
        .timeline({ delay: 0.3 })
        .set(body.current, { clipPath: tornEdge(desk ? "right" : "bottom") })
        .set(stub.current, { clipPath: tornEdge(desk ? "left" : "top"), transformOrigin: desk ? "0% 100%" : "100% 0%" })
        .to(stub.current, { rotation: desk ? 5 : -4, x: desk ? 6 : 0, y: desk ? 0 : 8, duration: 0.34, ease: "power2.in", onStart: () => sound.tick() })
        .to(stub.current, {
          rotation: desk ? 22 : -15, x: desk ? 90 : -24, y: desk ? 240 : 280, autoAlpha: 0, duration: 1.05, ease: "power2.in",
          onComplete: () => {
            setTorn(true);
            // a title tucked under the header comes back into view, unless the visitor has scrolled meanwhile
            const t = ticket.current!.getBoundingClientRect().top;
            if (t < 112 && Math.abs(scrollY - y) < 2) jump(scrollY + t - 112, false);
          },
        });
    });
  }, [sent]);

  const reset = () => {
    fx.current?.revert(); // the tear (and any earlier return) undone before the stub comes back
    busy.current = false;
    flushSync(() => {
      setSent(null);
      setTorn(false);
      setSending(false);
      setV({ ...EMPTY, eventType: preset.current });
      setErrors({});
      setTried(false);
      setSaid("");
    });
    if (document.documentElement.dataset.tier !== "calm")
      fx.current?.add(() => {
        gsap.fromTo(stub.current, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "expo.out", clearProps: "all" });
      });
    form.current?.querySelector<HTMLElement>('[name="firstName"]')?.focus();
  };

  // The foil shifts with the pointer on desktop and with scroll on phones; calm keeps it still.
  useEffect(() => {
    const f = foil.current, sec = root.current;
    if (!f || !sec || tier === "calm") return;
    if (isFinePointer()) {
      const move = (e: PointerEvent) => {
        f.style.setProperty("--fx", (e.clientX / innerWidth).toFixed(3));
        f.style.setProperty("--fy", (e.clientY / innerHeight).toFixed(3));
      };
      sec.addEventListener("pointermove", move);
      return () => sec.removeEventListener("pointermove", move);
    }
    const st = ScrollTrigger.create({
      trigger: ticket.current, start: "top bottom", end: "bottom top",
      onUpdate: (s) => f.style.setProperty("--fx", s.progress.toFixed(3)),
    });
    return () => st.kill();
  }, [tier]);

  const req = <b className="tk-req" aria-hidden> *</b>;
  const chips = (k: "eventType" | "budget", label: string, options: readonly string[], required: boolean) => (
    <fieldset className={`tk-field tk-field--${k}`} role="radiogroup" aria-labelledby={id(`${k}l`)}
      aria-required={required || undefined} aria-invalid={!!errors[k]}>
      <legend className="tk-label" id={id(`${k}l`)}>{label}{required && req}</legend>
      <div className="tk-chips">
        {options.map((o) => (
          <label key={o} className="tk-chip" data-t={k === "eventType" ? o.toLowerCase() : undefined}>
            <input type="radio" name={k} value={o} checked={v[k] === o} aria-describedby={id(`${k}e`)}
              onChange={() => {
                change(k, o);
                sound.tick();
              }}
              onBlur={() => leave(k)} />
            <span className="tk-chip__face"><i aria-hidden />{o}</span>
          </label>
        ))}
      </div>
      <p className="tk-err" id={id(`${k}e`)}>{errors[k]}</p>
    </fieldset>
  );

  const type = v.eventType.toLowerCase();
  const no = v.date ? `AP·${v.date.slice(2).replaceAll("-", "")}` : "AP·––––––";

  return (
    <section ref={root} id="book" className="u-section tk" data-cue="electric" aria-labelledby={id("t")}>
      <Suspense fallback={null}>
        <TypeParam onType={onType} />
      </Suspense>
      <div className="tk__wrap u-wrap">
        <div className="tk__head">
          <p className="t-label tk__cue">CUE 09 · GUEST LIST</p>
          <RackTitle as="h2" id={id("t")} className="t-display tk__title" lines={TITLE} />
          <p className="t-lead tk__sub">{book.sub}</p>
        </div>

        <div className="tk-reach">
          <h3 className="t-label tk-reach__t">{book.reachOut}</h3>
          <ul className="tk-reach__list">
            <li>
              <a className="tk-reach__item" href={`mailto:${site.email}`}>
                <span className="tk-reach__ico"><Mail size={18} /></span>{site.email}
              </a>
            </li>
            <li>
              <a className="tk-reach__item" href={site.phoneHref}>
                <span className="tk-reach__ico"><Phone size={18} /></span>{site.phone}
              </a>
            </li>
            <li>
              <span className="tk-reach__item">
                <span className="tk-reach__ico"><Pin size={18} /></span>{site.location}
              </span>
            </li>
          </ul>
        </div>

        <div ref={ticket} className="tk-ticket" data-type={type || undefined} data-sent={sent ? "" : undefined}
          data-torn={torn ? "" : undefined}>
          <div ref={body} className="tk-body">
            <div ref={foil} className="tk-foil" aria-hidden>
              <i className="tk-foil__sheen" />
              <span>{site.name}</span>
              <span>Guest list</span>
            </div>

            {sent ? (
              <div className="tk-sent">
                <h3 ref={sentTitle} tabIndex={-1} className="t-display tk-sent__title">
                  {book.sent.title}, <em className="t-serif">{sent.firstName.trim()}.</em>
                </h3>
                <p className="t-lead tk-sent__copy">{book.sent.copy}</p>
                <dl className="tk-sent__meta">
                  <div className="tk-sent__guest"><dt>Guest</dt><dd>{sent.firstName.trim()} {sent.lastName.trim()}</dd></div>
                  <div><dt>Date</dt><dd>{ticketDate(sent.date)}</dd></div>
                  <div><dt>Event</dt><dd>{sent.eventType}</dd></div>
                </dl>
                <p className="tk-sent__note">{book.sent.preview}</p>
                <CtaButton variant="ghost" size="sm" icon="none" onClick={reset}>Send another enquiry</CtaButton>
              </div>
            ) : (
              <form ref={form} className="tk-form" noValidate onSubmit={submit} aria-labelledby={id("t")}
                onFocus={(e) => (heard.current = errors[e.target.name as Key])}>
                <div className="tk-fields">
                  {TEXT.map((f) => (
                    <div key={f.k} className={`tk-field tk-field--${f.k}`}>
                      <label className="tk-label" htmlFor={id(f.k)}>{f.label}{req}</label>
                      <input id={id(f.k)} name={f.k} className="tk-in" type={f.type} autoComplete={f.ac} autoCorrect="off"
                        spellCheck={false} aria-required="true" aria-invalid={!!errors[f.k]} aria-describedby={id(`${f.k}e`)}
                        value={v[f.k]} onChange={(e) => change(f.k, e.target.value)} onBlur={() => leave(f.k)} />
                      <p className="tk-err" id={id(`${f.k}e`)}>{errors[f.k]}</p>
                    </div>
                  ))}
                  <div className="tk-field tk-field--date" data-empty={v.date ? undefined : ""}>
                    <label className="tk-label" htmlFor={id("date")}>Event date{req}</label>
                    <div className="tk-date">
                      <input id={id("date")} name="date" className="tk-in tk-in--date" type="date" min={today || undefined}
                        aria-required="true" aria-invalid={!!errors.date} aria-describedby={id("datee")}
                        value={v.date} onChange={(e) => change("date", e.target.value)} onBlur={() => leave("date")} />
                      <span className="tk-date__hint" aria-hidden>DD / MM / YYYY</span>
                    </div>
                    <p className="tk-err" id={id("datee")}>{errors.date}</p>
                  </div>
                  {chips("eventType", "Event type", book.eventTypes, true)}
                  {chips("budget", "Budget", book.budgets, false)}
                  <div className="tk-field tk-field--message">
                    <label className="tk-label" htmlFor={id("message")}>Message</label>
                    <textarea id={id("message")} name="message" className="tk-in tk-in--area" rows={4}
                      placeholder={book.messagePlaceholder} value={v.message} onChange={(e) => change("message", e.target.value)} />
                  </div>
                </div>
                <div className="tk-send">
                  <CtaButton type="submit" disabled={!today || sending}>{book.submit}</CtaButton>
                </div>
                <p className="u-sr" aria-live="polite">{said}</p>
              </form>
            )}
          </div>

          <div ref={stub} className="tk-stub" aria-hidden>
            <div className="tk-stub__top">
              <p className="tk-stub__admit"><b>ADMIT ONE</b> <span><i>·</i> ASTRO PHOTOBOT</span></p>
              <Logo word={false} className="tk-stub__logo" />
            </div>
            <p className="tk-stub__no">Nº {no}</p>
            <dl className="tk-stub__meta">
              <div><dt>Date</dt><dd data-empty={v.date ? undefined : ""}>{v.date ? ticketDate(v.date) : "––– –– ––– ––––"}</dd></div>
              <div><dt>Event</dt><dd className="tk-stub__type" data-empty={v.eventType ? undefined : ""}>{v.eventType || "––––––"}</dd></div>
            </dl>
            <span className="tk-bars">
              {bars(`${v.date}|${v.eventType}`).map((t, i) => <i key={i} style={{ transform: t }} />)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

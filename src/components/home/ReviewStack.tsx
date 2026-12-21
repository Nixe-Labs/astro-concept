"use client";
import "@/styles/rv.css";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useDrag } from "@use-gesture/react";
import RackTitle from "@/components/ui/RackTitle";
import GoogleBadge from "@/components/ui/GoogleBadge";
import { ArrowRight, Star } from "@/components/ui/icons";
import { reviews, reviewsTitle, type Review } from "@/lib/content";
import { asset, reviewPhotos } from "@/lib/media";
import { srcSetOf } from "@/lib/img";
import { gsap } from "@/lib/motion";
import { sound } from "@/lib/sound";

// How each print lies in the pile: its own tilt (deg) and how far it sticks out from under the top one (px).
// Fixed per index, so the server and the client draw the same pile.
const LIE = [
  { r: -3.2, x: -12, y: 7 },
  { r: 2.6, x: 13, y: -5 },
  { r: -1.4, x: -5, y: 12 },
  { r: 4, x: 10, y: 6 },
  { r: -2.4, x: -14, y: -2 },
  { r: 1.6, x: 6, y: 13 },
];
const pad = (n: number) => String(n).padStart(2, "0");
const calm = () => document.documentElement.dataset.tier === "calm";
// every print is the same size, so a long quote steps its type down (Shelly's, the longest, is the smallest)
const fit = (q: string) => (q.length > 480 ? "s" : q.length > 360 ? "m" : "l");
// a review's photo, by its place in the full list (occasion pages pass a few of them)
const photoOf = (r: Review) => reviewPhotos[reviews.findIndex((x) => x.name === r.name)];

/**
 * Scene 7 (spec §7.7): the reviews as a pile of instant prints on a table under a warm lamp. Tap the top print to
 * turn it over and read the review; swipe or drag it to toss it aside, and it slides back in under the pile.
 * Reused on occasion pages with their own reviews, id and title.
 */
export default function ReviewStack({
  reviews: list = reviews, id = "reviews", title = reviewsTitle, label = "CUE 06 · After party",
}: { reviews?: Review[]; id?: string; title?: string; label?: string }) {
  const n = list.length;
  const [top, setTop] = useState(0);
  const [flip, setFlip] = useState<number | null>(null);
  // a tossed print keeps its layer over the pile until it's clear of it, then drops to the bottom
  const [hold, setHold] = useState<Record<number, number | undefined>>({});
  // the viewfinder cursor lets go of the photo while the print is dragged (it can't follow a moving frame)
  const [drag, setDrag] = useState(false);
  const pile = useRef<HTMLDivElement>(null);
  const tosses = useRef<(HTMLButtonElement | null)[]>([]);
  const ctx = useRef<gsap.Context | null>(null); // every tween here, reverted on unmount
  const deal = useRef<gsap.core.Timeline | null>(null);
  const refocus = useRef(false);

  // the title in two lines of about equal length, the last word in the serif
  const words = title.split(" ");
  const off = (i: number) => Math.abs(words.slice(0, i).join(" ").length * 2 - title.length);
  const cut = words.reduce((c, _, i) => (i && off(i) < off(c) ? i : c), words.length - 1);
  const head = words.slice(0, cut).join(" ");
  const tail = <>{words.slice(cut, -1).join(" ")} <em className="t-serif">{words.at(-1)}</em></>;
  // the space keeps the heading's text whole ("What our customers say"): RackTitle's lines are blocks
  const lines = head ? [`${head} `, tail] : [tail];

  /** Next: print k is tossed off to one side, over the pile, then slides back in under it.
   *  Prev (back): print k, the bottom one, is laid straight back on top, sliding in from that side. */
  const fly = (k: number, side: number, back: boolean) => {
    const el = tosses.current[k];
    if (!el) return;
    const w = el.offsetWidth;
    setHold((h) => ({ ...h, [k]: back ? undefined : n + 1 }));
    ctx.current?.add(() => {
      gsap.killTweensOf(el); // a killed toss never runs its onComplete, so it can't drop the print mid-flight
      if (back) {
        // caught mid-toss it comes straight back from where it is; otherwise it starts off the table
        if (Math.abs(Number(gsap.getProperty(el, "x"))) < w * 0.25) gsap.set(el, { x: side * w * 1.1, y: 0, rotation: side * 8, "--lift": 1 });
        gsap.to(el, { x: 0, y: 0, rotation: 0, scale: 1, "--lift": 0, "--gx": 0, duration: 0.6, ease: "power3.out" });
        return;
      }
      gsap.to(el, {
        x: side * w * 1.1, y: -w * 0.05, rotation: `+=${side * 12}`, scale: 1, "--lift": 1, "--gx": 0, duration: 0.42, ease: "power3.out",
        onComplete: () => {
          setHold((h) => ({ ...h, [k]: undefined }));
          setFlip((f) => (f === k ? null : f)); // it lands face up
          gsap.to(el, { x: 0, y: 0, rotation: 0, "--lift": 0, duration: 0.8, ease: "power3.inOut" });
        },
      });
    });
  };

  /** 1: the top print goes under the pile. -1: the bottom one comes back on top. */
  const go = (dir: 1 | -1, side = -1) => {
    deal.current?.progress(1);
    refocus.current = !!pile.current?.contains(document.activeElement);
    setTop((top + dir + n) % n);
    if (calm()) setFlip(null);
    else fly(dir === 1 ? top : (top - 1 + n) % n, side, dir === -1);
  };

  const bind = useDrag(
    ({ first, active, tap, movement: [mx], velocity: [vx], direction: [dx], initial: [, iy], memo }) => {
      const el = tosses.current[top];
      if (!el || tap || calm()) return memo;
      if (first) {
        deal.current?.progress(1);
        gsap.killTweensOf(el); // caught mid-flight: it's in hand now, so it's on top of the pile
        setHold((h) => ({ ...h, [top]: undefined }));
        const r = el.getBoundingClientRect();
        // a print pivots round the finger: held above its middle it swings one way, below it the other
        memo = { p: iy < r.top + r.height / 2 ? 1 : -1, x: Number(gsap.getProperty(el, "x")), w: el.offsetWidth };
      }
      setDrag(active);
      const { p, w } = memo;
      const x = memo.x + mx;
      if (active)
        gsap.set(el, {
          x, rotation: gsap.utils.clamp(-18, 18, (x / w) * 22 * p), scale: 1.035, "--lift": 1, "--gx": gsap.utils.clamp(-1, 1, x / w),
        });
      else if (Math.abs(x) > w * 0.32 || (vx > 0.45 && Math.sign(dx) === Math.sign(x))) go(1, Math.sign(x));
      else ctx.current?.add(() => gsap.to(el, { x: 0, y: 0, rotation: 0, scale: 1, "--lift": 0, "--gx": 0, duration: 0.9, ease: "elastic.out(1, 0.55)" }));
      return memo;
    },
    // horizontal drags only: a gesture that starts vertically is the page scrolling, and never reaches the handler
    { axis: "x", axisThreshold: { mouse: 4, touch: 4 }, filterTaps: true, pointer: { keys: false } },
  );

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    go(e.key === "ArrowRight" ? 1 : -1);
  };

  // the prints are dealt onto the table as the pile comes into view (calm: they're simply there)
  useEffect(() => {
    const el = pile.current!;
    const c = (ctx.current = gsap.context(() => {}, pile));
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        el.classList.add("is-dealt");
        // paper is opaque: a print appears whole as it's dealt (a fade, however short, shows the one under it through
        // for a frame or two), already falling fast, then lands and settles its shadow
        const stagger = { each: 0.085, from: "end" } as const;
        c.add(() => {
          deal.current = gsap.timeline({ paused: true })
            .from(tosses.current, {
              x: (i) => (i % 2 ? 70 : -70), y: -180, rotation: (i) => (i % 2 ? 18 : -15), scale: 1.12, "--lift": 1,
              duration: 1.1, ease: "expo.out", stagger, clearProps: "transform",
            }, 0)
            // (steps: 0 then 1, nothing between; a zero duration would drop the stagger and show them all at once)
            .from(tosses.current, { opacity: 0, duration: 0.001, ease: "steps(1)", stagger, clearProps: "opacity" }, 0);
        });
        // the photos are decoded first, or the top print falls as an empty frame (capped: a slow photo can't hold it)
        const decoded = [...el.querySelectorAll("img")].map((i) => i.decode().catch(() => {}));
        // (not if a toss already finished it: replaying a finished deal would clear an in-flight toss's transform)
        Promise.race([Promise.all(decoded), new Promise((r) => setTimeout(r, 500))]).then(() => {
          if (deal.current?.progress() === 0) deal.current.play();
        });
      },
      { threshold: 0.3 },
    );
    if (!calm()) io.observe(el);
    return () => {
      io.disconnect();
      c.revert();
      deal.current = null;
    };
  }, []);

  // keyboard focus on the top print follows the new top print (the old one is inert now)
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    tosses.current[top]?.focus({ preventScroll: true });
  }, [top]);

  return (
    <section id={id} className="u-section rv" data-cue="amber" aria-labelledby={`${id}-title`}>
      <div className="u-wrap rv__wrap">
        <header className="rv__head">
          <p className="t-label rv__label">{label}</p>
          <RackTitle id={`${id}-title`} className="rv__title t-display" lines={lines} />
          <GoogleBadge className="rv__badge" />
        </header>

        <ul className="u-sr" aria-label="All reviews">
          {list.map((r) => {
            const photo = photoOf(r);
            return (
              <li key={r.name}>
                <blockquote>{r.quote}</blockquote>
                <p>— {r.name}, {r.context}</p>
                {photo && <p>Photo: {photo.alt}</p>}
              </li>
            );
          })}
        </ul>

        <div className="rv-stack" role="region" aria-roledescription="carousel" aria-label="Customer reviews"
          tabIndex={0} onKeyDown={onKey}>
          <div ref={pile} className="rv-pile">
            {list.map((r, k) => {
              const d = (k - top + n) % n;
              const lie = LIE[k % LIE.length];
              const photo = photoOf(r);
              return (
                <div key={r.name} className={`rv-print${d ? "" : " is-top"}`} role="group" aria-roledescription="slide"
                  aria-label={`${k + 1} of ${n}`} aria-hidden={d > 0 || undefined} inert={d > 0} data-flipped={flip === k}
                  style={{
                    "--x": d ? lie.x : 0, "--y": d ? lie.y + Math.min(d, 3) * 2 : 0, "--r": d ? lie.r : lie.r * 0.45,
                    "--d": Math.min(d, 3), zIndex: hold[k] ?? n - d,
                  } as CSSProperties}>
                  <button type="button" className="rv-print__toss" aria-pressed={flip === k}
                    aria-label={`Turn over ${r.name}'s print`}
                    ref={(el) => {
                      tosses.current[k] = el;
                    }}
                    onClick={() => {
                      setFlip((f) => (f === k ? null : k));
                      sound.tick();
                    }}
                    {...(d ? {} : bind())}>
                    <span className="rv-print__card">
                      <span className="rv-print__face rv-print__front">
                        <span className="rv-print__photo" data-cursor={drag ? undefined : "frame"}>
                          {photo && (
                            <img src={asset(photo.src)} srcSet={srcSetOf(photo)} sizes="(min-width: 1200px) 380px, (min-width: 411px) 320px, 78vw"
                              width={photo.w} height={photo.h} alt={photo.alt} loading="lazy" decoding="async" draggable={false} />
                          )}
                        </span>
                        <span className="rv-print__cap">
                          <span className="rv-print__name">{r.name}</span>
                          <span className="rv-print__ctx">{r.context}</span>
                        </span>
                      </span>
                      <span className="rv-print__face rv-print__back">
                        <span className="rv-print__stars">{[0, 1, 2, 3, 4].map((s) => <Star key={s} />)}</span>
                        <span className={`rv-print__quote rv-print__quote--${fit(r.quote)}`}>
                          {r.quote.split(/\n+/).map((p, i) => <span key={i}>{p}</span>)}
                        </span>
                        <span className="rv-print__by">
                          — <span className="rv-print__by-name">{r.name}</span> <span className="rv-print__by-ctx">· {r.context}</span>
                        </span>
                      </span>
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          <p className="rv-hint t-label" aria-hidden>
            <span className="rv-hint__touch">Tap to turn<i> · swipe to toss</i></span>
            <span className="rv-hint__fine">Click to turn<i> · drag to toss</i></span>
          </p>
          <div className="rv-ctrl">
            <button type="button" className="rv-ctrl__btn rv-ctrl__btn--prev" aria-label="Previous review" onClick={() => go(-1)}>
              <ArrowRight size={18} />
            </button>
            <p className="rv-count" aria-hidden>
              <span key={top} className="rv-count__n">{pad(top + 1)}</span> / {pad(n)}
            </p>
            <button type="button" className="rv-ctrl__btn" aria-label="Next review" onClick={() => go(1)}>
              <ArrowRight size={18} />
            </button>
          </div>
          <p className="u-sr" aria-live="polite">{`Review ${top + 1} of ${n}: ${list[top].name}, ${list[top].context}`}</p>
        </div>
      </div>
    </section>
  );
}

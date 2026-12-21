"use client";
import "@/styles/oh.css";
import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import LitFrame from "@/components/ui/LitFrame";
import RackTitle from "@/components/ui/RackTitle";
import { GoogleG, Star } from "@/components/ui/icons";
import { overheard } from "@/lib/content";
import { asset, clips } from "@/lib/media";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { sound } from "@/lib/sound";
import { useTier, useTierReady } from "@/lib/stage";

// Each captioned clip's burned-in caption, % of the frame height from the top (media report, task 2). The band covers it.
const BANDS: Partial<Record<string, [number, number]>> = { ohAwesome: [61, 75], ohBetter: [51, 73] };
// The one emotional word of each beat, set in the serif italic.
const ACCENTS = ["awesome,", "better", "", "talking"];

/** A quote as separate words, so it racks in word by word and wraps at any width. Screen readers get it whole. */
const Words = ({ text, accent }: { text: string; accent: string }) => (
  <>
    <span className="u-sr">{text}</span>
    <span aria-hidden>
      {text.split(" ").map((w, i) => (
        <Fragment key={i}>
          <span className={w === accent ? "oh-w t-serif" : "oh-w"} style={{ "--i": i } as CSSProperties}>{w}</span>{" "}
        </Fragment>
      ))}
    </span>
  </>
);

// At most two flashes a second (WCAG 2.3.1 allows three): a fast fling or a fast scrub cuts without the white.
let lastFlash = -1e4;
const mayFlash = () => {
  const t = performance.now();
  if (t - lastFlash < 500) return false;
  lastFlash = t;
  return true;
};

/**
 * The frame develops from white (never the page flash). A compositor animation: its clock starts at the first frame it
 * paints, so that frame is white and the fade stays smooth even while the main thread stalls (a clip starting, words
 * racking in). The easing on the middle keyframe is the expo-out decay (--ease-out); WAAPI takes no CSS variables.
 */
const develop = (flash: Element) =>
  flash.animate([{ opacity: 1 }, { opacity: 1, offset: 0.12, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }, { opacity: 0 }], 960);
/** Ends a develop still running on a frame (a quick scrub back), so its inline opacity rules again. */
const halt = (flash: Element) => flash.getAnimations().forEach((a) => a.cancel());

const pop = (flash: Element) => {
  if (!mayFlash()) return;
  sound.shutter();
  develop(flash);
};

/** Phones (and tablets): no pin. Each frame flashes once it is half on screen; its title racks in as it scrolls into view. */
function arrivals(beats: HTMLElement[]) {
  for (const b of beats) {
    const f = b.querySelector(".oh-flash");
    if (f) ScrollTrigger.create({ trigger: f, start: "top 60%", once: true, onEnter: () => pop(f) });
    ScrollTrigger.create({
      trigger: b.querySelector(".oh-stars, .oh-quote, .oh-who"), start: "top 90%", once: true,
      onEnter: () => void (b.dataset.state = "in"),
    });
  }
  return () => beats.forEach((b) => delete b.dataset.state);
}

/** Desktop: the stage pins for four screens and each quarter is one beat. Cuts are flashes inside the frame. */
function pinned(root: HTMLElement, beats: HTMLElement[]) {
  const stage = root.querySelector<HTMLElement>(".oh-stage")!;
  const count = root.querySelector(".oh-count b")!;
  const flashOf = (i: number) => beats[i]?.querySelector(".oh-flash") ?? null;
  let cur = -1, arrived = false, cut: gsap.core.Timeline | undefined;
  // the hidden frames are display:none until their cut; warm their posters so a cut never lands on black
  for (const b of overheard) if (b.clip) new Image().src = asset(clips[b.clip].poster);

  const go = (next: number) => {
    if (next === cur) return;
    cut?.progress(1); // finish a cut still in flight
    const prev = cur, white = mayFlash();
    const out = white ? flashOf(prev) : null, into = white ? flashOf(next) : null;
    cur = next;
    count.textContent = String(Math.max(next, 0) + 1).padStart(2, "0");
    cut = gsap.timeline();
    if (out) {
      halt(out); // else a develop still running would hide this white-out, then let it pop up mid-fade
      cut.to(out, { opacity: 1, duration: 0.07, ease: "none" });
    }
    cut.call(() => {
      const left = beats[prev];
      if (left) {
        left.dataset.state = "out"; // quote blurs out, frame fades (unseen under the next one, or into the card)
        gsap.delayedCall(0.65, () => left.dataset.state === "out" && (left.dataset.state = "idle"));
      }
      if (next >= 0) beats[next].dataset.state = "in";
      // the incoming frame may still be white from when it last left, or still developing: clear it, then develop
      // from white for a flash cut
      const f = flashOf(next);
      if (f) {
        halt(f);
        gsap.set(f, { opacity: 0 });
        if (into) develop(f);
      }
      if (out || into) sound.shutter();
    });
  };

  root.classList.add("is-pinned"); // CSS stacks the beats inside one 100vh stage
  const pin = ScrollTrigger.create({
    trigger: stage, pin: true, start: "top top", end: "+=400%", anticipatePin: 1,
    onUpdate: (s) => {
      stage.style.setProperty("--oh-p", s.progress.toFixed(4));
      const at = s.progress * 4, next = Math.min(3, Math.floor(at));
      // hysteresis: resting on a quarter line must not flicker between two beats
      if (arrived && !(Math.abs(next - cur) === 1 && Math.abs(at - Math.max(next, cur)) < 0.04)) go(next);
    },
  });
  ScrollTrigger.create({
    trigger: stage, start: "top 70%",
    onEnter: () => {
      arrived = true;
      go(Math.min(3, Math.floor(pin.progress * 4)));
    },
    onLeaveBack: () => {
      arrived = false;
      go(-1);
    },
  });
  ScrollTrigger.refresh(); // the stage just changed height; everything below re-measures

  return () => {
    cut?.kill();
    root.classList.remove("is-pinned");
    stage.style.removeProperty("--oh-p");
    beats.forEach((b) => {
      delete b.dataset.state;
      b.querySelector<HTMLElement>(".oh-flash")?.style.removeProperty("opacity");
    });
  };
}

/** Scene 4 (spec §7.4): real reactions from their own footage, set like film titles, letterboxed. */
export default function Overheard() {
  const root = useRef<HTMLElement>(null);
  const ready = useTierReady();
  const calm = useTier() === "calm";

  useEffect(() => {
    const el = root.current;
    if (!el || !ready || calm) return; // calm: no pin, no flashes, the finished state straight from CSS
    const beats = [...el.querySelectorAll<HTMLElement>(".oh-beat")];
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => pinned(el, beats));
    mm.add("(max-width: 899.98px)", () => arrivals(beats));
    return () => mm.revert();
  }, [ready, calm]);

  return (
    <section id="overheard" ref={root} className="u-section oh" data-cue="party" aria-labelledby="oh-title">
      <div className="oh-stage">
        <div className="oh-bar oh-bar--top">
          <i className="oh-dot" aria-hidden />
          <RackTitle as="h2" id="oh-title" className="oh-label t-label" lines={["Cue 03 · Overheard"]} />
        </div>

        <div className="oh-beats">
          {overheard.map(({ quote, who, clip }, i) => {
            const band = clip && quote ? BANDS[clip] : undefined;
            return (
              <figure
                key={i} className={`oh-beat${clip ? "" : " oh-card"}${band ? " oh-capped" : ""}`} data-beat={i + 1}
                style={band ? ({ "--oh-t": band[0], "--oh-b": band[1] } as CSSProperties) : undefined}
              >
                {clip ? (
                  <LitFrame media={clips[clip]} className="oh-frame">
                    {/* frosted glass over the burned-in caption, with no words: the display quote is their one rendering */}
                    {band && (
                      <span className="oh-band" aria-hidden>
                        <img className="oh-band__glass" src={asset(clips[clip].poster)} alt="" loading="lazy" decoding="async" />
                      </span>
                    )}
                    <span className="oh-flash" aria-hidden />
                  </LitFrame>
                ) : (
                  <div className="oh-stars" role="img" aria-label="5 stars on Google">
                    <GoogleG size={18} />
                    {[0, 1, 2, 3, 4].map((k) => (
                      <span key={k} className="oh-star" style={{ "--i": k } as CSSProperties}><Star size={20} /></span>
                    ))}
                  </div>
                )}
                {quote && (
                  <blockquote className="oh-quote t-display">
                    <p><Words text={quote} accent={ACCENTS[i]} /></p>
                  </blockquote>
                )}
                <figcaption className="oh-who t-label">{who}</figcaption>
              </figure>
            );
          })}
        </div>

        <div className="oh-bar oh-bar--bot" aria-hidden>
          <span className="oh-count"><b>01</b> / 04</span>
          <span className="oh-prog"><i /></span>
        </div>
      </div>
    </section>
  );
}

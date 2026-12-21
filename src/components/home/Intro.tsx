"use client";
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import "@/styles/in.css";
import { ArrowRight } from "@/components/ui/icons";
import { site } from "@/lib/content";
import { flash } from "@/lib/flash";
import { lockScroll } from "@/lib/scroll";
import { INTRO_KEY } from "@/lib/session";
import { sound } from "@/lib/sound";
import { useStage, useTierReady } from "@/lib/stage";

const COUNT = ["3", "2", "1"];
const START = 350; // ms into the sequence: the first numeral (the lamp strikes at 150, in.css)
const STEP = 430; // ms per numeral, one full ring each
const FLASH_AT = START + COUNT.length * STEP; // the last ring is full
const FAILSAFE = 6000; // in.css lifts a stalled overlay at this mark; a hydration later than that skips the intro
const SKIPS = ["pointerdown", "click", "wheel", "touchmove", "keydown"] as const;
// SKIP is on screen from first paint, before the page hydrates: note any skip from then on, for the mount to act on
const EARLY_SKIP = `(function(){var d=document.documentElement;if(d.dataset.intro==="1")${JSON.stringify(SKIPS)}.forEach(function(t){addEventListener(t,function(){d.dataset.introSkip="1"},{once:true,passive:true,capture:true})})})()`;

const pad = (n: number) => String(n).padStart(2, "0");
/** HH:MM:SS:FF at 25 fps. */
const timecode = (ms: number) => {
  const f = Math.floor(ms / 40);
  return `00:${pad(Math.floor(f / 1500) % 60)}:${pad(Math.floor(f / 25) % 60)}:${pad(f % 25)}`;
};

// An unmount mid-intro hands over on the next tick; StrictMode's dev remount comes first and cancels it.
let handOverLater = 0;

/**
 * The opening (spec §7.1): black, letterbox bars, a spotlight strikes, a photo-booth 3·2·1 with a ring filling
 * around each numeral, then the camera flash; at its peak the overlay goes and the hero develops underneath.
 * The overlay is server HTML that only html[data-intro="1"] shows (the head script decides before first paint).
 */
export default function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const skip = useRef<() => void>(undefined);

  // a layout effect: the class lands before the first paint, so the countdown is already running on the compositor
  // while the rest of the page's effects (GSAP, WebGL) run
  useLayoutEffect(() => {
    clearTimeout(handOverLater);
    const html = document.documentElement;
    const handOver = () => {
      html.dataset.intro = "0"; // in.css hides the overlay
      lockScroll(false);
      useStage.setState({ intro: "done" });
    };
    const el = root.current!;
    // (once running, StrictMode's dev re-run must not trip the failsafe: it would cut to the page with no flash)
    if (html.dataset.intro !== "1" || (performance.now() > FAILSAFE && !el.classList.contains("is-run"))) {
      html.dataset.intro = "0";
      useStage.setState({ intro: "done" });
      return;
    }

    useStage.setState({ intro: "playing" });
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {}
    lockScroll(true);
    el.classList.add("is-run"); // starts the CSS sequence: it stays smooth on the compositor while the page hydrates

    let fired = false;
    const t0 = performance.now();
    const ticker = setInterval(() => {
      if (clock.current) clock.current.textContent = timecode(performance.now() - t0);
    }, 40);
    // JS follows the animations, not timers: they start on the next rendered frame, which a busy main thread delays,
    // so a timer from mount would flash before the last ring has filled.
    const onStart = (e: AnimationEvent) => e.animationName === "in-num-in" && sound.tick();
    const onEnd = (e: AnimationEvent) => e.animationName === "in-orbit" && fire(); // the head's third lap: ring 3 full
    const fallback = setTimeout(fire, FLASH_AT + 1000); // should animation events never arrive
    const stop = () => {
      clearInterval(ticker);
      clearTimeout(fallback);
      el.removeEventListener("animationstart", onStart);
      el.removeEventListener("animationend", onEnd);
      SKIPS.forEach((e) => removeEventListener(e, fire));
    };
    async function fire(skippedBy?: Event) {
      if (fired) return;
      fired = true;
      stop();
      // the tap that skipped ends after the overlay has gone: its click must not land on the CTA it was covering.
      // Only that one click: when the countdown simply ends, the visitor's next tap is theirs.
      if (skippedBy) {
        const swallow = (e: Event) => (e.preventDefault(), e.stopPropagation());
        addEventListener("click", swallow, { capture: true, once: true });
        setTimeout(() => removeEventListener("click", swallow, true), 600);
      }
      await flash({ streak: true }); // resolves at the peak: swap what's under the white
      handOver();
    }
    el.addEventListener("animationstart", onStart);
    el.addEventListener("animationend", onEnd);
    SKIPS.forEach((e) => addEventListener(e, fire, { passive: true }));
    skip.current = fire;

    return () => {
      stop();
      if (!fired) handOverLater = window.setTimeout(handOver, 0);
    };
  }, []);

  // A skip noted before hydration (EARLY_SKIP) fires once the shell is up. Before that, flash() has no handler and
  // resolves at once (a cut, not a flash): FlashLayer registers in its own effect, which can come after this
  // component's; TierProbe, beside it in the layout, decides the tier in that same pass.
  const shellReady = useTierReady();
  useEffect(() => {
    if (!shellReady || document.documentElement.dataset.introSkip !== "1") return;
    const t = setTimeout(() => skip.current?.()); // after StrictMode's dev re-run, so only the live mount fires
    return () => clearTimeout(t);
  }, [shellReady]);

  return (
    <div
      ref={root}
      className="in"
      data-lenis-prevent
      style={{ "--start": `${START}ms`, "--step": `${STEP}ms` } as CSSProperties}
    >
      <div className="in__scene" aria-hidden>
        <div className="in__cone" />
        <div className="in__dust" />
        <div className="in__pool" />
        <p className="in__cue">Strike a pose</p>
        <div className="in__dial">
          {/* the head's glow: the same dash again, under a blur applied to this whole layer (in.css) */}
          <svg className="in__ring in__glow" viewBox="0 0 100 100">
            <circle className="in__head" cx="50" cy="50" r="45" />
          </svg>
          <svg className="in__ring" viewBox="0 0 100 100">
            <circle className="in__bezel" cx="50" cy="50" r="49" />
            <circle className="in__track" cx="50" cy="50" r="45" />
            {COUNT.map((n, i) => (
              <circle key={n} className="in__arc" cx="50" cy="50" r="45" style={{ "--i": i } as CSSProperties} />
            ))}
            {/* the glowing head: a dot dashed on the arcs' own path, painted in the same frame as the arc it leads */}
            <circle className="in__head" cx="50" cy="50" r="45" />
          </svg>
          {/* entrance on the outer span, exit on the inner: WebKit's compositor drops an animation that has a later,
              still-delayed one stacked on the same properties */}
          {COUNT.map((n, i) => (
            <span key={n} className="in__num" style={{ "--i": i } as CSSProperties}><span>{n}</span></span>
          ))}
        </div>
        <div className="in__bar in__bar--top">
          <span className="in__rec"><i /> Rec <span ref={clock}>00:00:00:00</span></span>
        </div>
        <div className="in__bar in__bar--bottom">
          <span>{site.name} · Melbourne</span>
        </div>
        <div className="in__grain" />
      </div>
      {/* any tap, click, wheel or key skips (window listeners above); this is the visible, focusable way */}
      <button type="button" className="in__skip" aria-label="Skip intro">
        Skip <ArrowRight size={14} />
      </button>
      {/* runs once, from the server HTML; text/plain on the client keeps React from warning about it (Next's
          preventing-flash-before-hydration guide) */}
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: EARLY_SKIP }}
      />
    </div>
  );
}

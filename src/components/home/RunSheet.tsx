"use client";
import "@/styles/rs.css";
import { useEffect, useId, useRef } from "react";
import { usePathname } from "next/navigation";
import RackTitle from "@/components/ui/RackTitle";
import CtaButton from "@/components/ui/CtaButton";
import Logo from "@/components/ui/Logo";
import { inclusions, inclusionsLabel, inclusionsTitle, pricingNote, steps } from "@/lib/content";
import { homeAnchor } from "@/lib/links";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { sound } from "@/lib/sound";

// "Everything is / taken care of", the emotional word in the serif
const [w1, w2, w3, w4, w5] = inclusionsTitle.split(" ");
const TITLE = [`${w1} ${w2} `, <>{w3} <em className="t-serif">{w4}</em> {w5}</>];

// An em dash never starts a line: it keeps a no-break space to the word before it (same words, typeset)
const bind = (s: string) => s.replace(" —", "\u00a0—");

// Relative times only: no clock times are invented (spec §7.9)
const BLOCKS = [
  { when: "Before doors", steps: [0, 1] },
  { when: "Doors open · all night", steps: [2] },
  { when: "After", steps: [3] },
];

// Three hand-drawn ticks, so the column reads as a pen rather than a font. pathLength=1 lets CSS draw them.
const PEN = [
  "M7.4 16.6c1.6 1.2 3.1 3.1 4.7 6.2C15.3 15.4 20.5 8.6 28.6 3.3",
  "M6.8 17.9c.5-.1 1 .1 1.5.4 1.4 1 2.6 2.6 3.7 4.9 2.6-6.6 7.6-13.1 15.9-20.1",
  "M8.1 15.8c1.1 1.7 2.4 3.7 3.5 6.7C16 14.6 21.3 8.3 29.2 4.3",
];

/** The stamp drops for this long before it hits the paper (matches rs-thunk's 70% keyframe). */
const IMPACT_MS = 290;
/** Rows crossed in one flick are ticked one after another, this far apart, like a hand going down the list. */
const PEN_GAP_MS = 90;

function Tick({ i }: { i: number }) {
  return (
    <svg className="rs-tick" viewBox="0 0 32 32" aria-hidden>
      <rect className="rs-tick__box" x="4.5" y="10" width="15.5" height="15.5" rx="1.6" />
      <path className="rs-tick__pen" d={PEN[i % PEN.length]} pathLength={1} />
    </svg>
  );
}

/** A low-profile board clip in brushed steel, lit from the top-left. */
function Clip() {
  const id = useId();
  return (
    <svg className="rs-clip" viewBox="0 0 220 74" aria-hidden>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6f9fc" />
          <stop offset=".18" stopColor="#c9d1da" />
          <stop offset=".55" stopColor="#8d96a1" />
          <stop offset=".82" stopColor="#5e6671" />
          <stop offset="1" stopColor="#9aa3ae" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".3" stopColor="#d3dae2" />
          <stop offset=".62" stopColor="#8b949f" />
          <stop offset="1" stopColor="#626a75" />
        </linearGradient>
        <radialGradient id={`${id}r`} cx=".35" cy=".3" r=".75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".5" stopColor="#a3acb7" />
          <stop offset="1" stopColor="#4b525c" />
        </radialGradient>
      </defs>
      {/* the bar riveted across the board */}
      <rect x="2" y="38" width="216" height="30" rx="11" fill={`url(#${id}b)`} />
      <path d="M13 39.5h194" stroke="#fff" strokeOpacity=".7" strokeWidth="1" strokeLinecap="round" />
      <circle cx="19" cy="53" r="4.6" fill={`url(#${id}r)`} />
      <circle cx="201" cy="53" r="4.6" fill={`url(#${id}r)`} />
      {/* the lever, with its hanging slot */}
      <path d="M58 60V20c0-9 7-16 16-16h72c9 0 16 7 16 16v40z" fill={`url(#${id}l)`} />
      <path d="M62 21c0-7 5-12.6 12.4-12.6h71.2C153 8.4 158 14 158 21" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.1" />
      <rect x="92" y="15" width="36" height="12" rx="6" fill="#111317" />
      <path d="M95 26.2h30" stroke="#fff" strokeOpacity=".35" strokeWidth="1" strokeLinecap="round" />
      <path d="M58 58.5h104" stroke="#2b3038" strokeOpacity=".55" strokeWidth="1.4" />
    </svg>
  );
}

/**
 * Scene 9 (spec §7.9): their four steps and the eleven inclusions as a production run sheet clipped to a board under
 * a cool work lamp. Each row is ticked in pen as it crosses ~70% of the screen; at the end the sheet is stamped.
 * Calm (and no JS): the finished sheet, every tick drawn and the stamp on.
 */
export default function RunSheet() {
  const root = useRef<HTMLElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const el = root.current!;
    // React renders data-ticked/data-stamped once as "false" and never re-renders them, so these writes stick
    const rows = [...el.querySelectorAll<HTMLElement>("[data-ticked]")];
    if (document.documentElement.dataset.tier === "calm") {
      rows.forEach((r) => (r.dataset.ticked = "true"));
      el.dataset.stamped = "true";
      return;
    }
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const queued = new Set<HTMLElement>();
    let pen = 0; // when the pen is free for the next row
    const tick = (r: HTMLElement) => {
      if (queued.has(r)) return;
      queued.add(r);
      const now = performance.now();
      pen = Math.max(now, pen + PEN_GAP_MS);
      at(pen - now, () => (r.dataset.ticked = "true"));
    };
    const stamp = el.querySelector<HTMLElement>(".rs-stamp")!;
    const ctx = gsap.context(() => {
      // ScrollTrigger (not an IntersectionObserver) so a jump straight past a row still ticks it
      for (const r of rows) ScrollTrigger.create({ trigger: r, start: "top 70%", once: true, onEnter: () => tick(r) });
      ScrollTrigger.create({
        trigger: stamp, start: "top 70%", once: true,
        onEnter: () => {
          rows.forEach(tick);
          // once the last tick has landed, the thunk; the shake (CSS) and the sound are timed to its impact
          const now = performance.now();
          at(Math.max(250, pen + 380 - now), () => {
            // jumped past (a deep link to #book, a restored scroll, the nav's jump): stamped out of sight, no thunk, no sound
            const seen = ScrollTrigger.isInViewport(stamp);
            el.dataset.stamped = seen ? "true" : "set";
            if (seen) at(IMPACT_MS, () => sound.tick());
          });
        },
      });
    }, el);
    // the mono face changes every row's height when it lands
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => {
      ctx.revert();
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <section ref={root} id="how" className="u-section rs" data-cue="work" data-stamped="false" aria-labelledby="rs-title">
      <header className="u-wrap rs__head">
        <p className="t-label rs__label">CUE 08 · Run sheet</p>
        <RackTitle id="rs-title" className="t-display rs__title" lines={TITLE} />
      </header>

      <div className="rs-desk">
        <div className="rs-board">
          <Clip />
          <div className="rs-paper">
            <div className="rs-doc">
              <p className="rs-doc__kicker">Run sheet — your event</p>
              <p className="rs-doc__name">Astro Photobot</p>
              <p className="rs-doc__meta">
                {/* each dot travels with the item after it, so a narrow phone wraps to "· Pack down", never a dangling dot */}
                <span>On-site attendant</span> <span>· Full setup</span> <span>· Pack down</span>
              </p>
              <span className="rs-doc__mark"><Logo word={false} /></span>
            </div>

            <div className="rs-cols" aria-hidden><span>When</span><span>What</span><span>Done</span></div>
            <dl className="rs-blocks">
              {BLOCKS.map((b) => (
                <div className="rs-block" key={b.when}>
                  <dt className="rs-when">{b.when}</dt>
                  {b.steps.map((i) => (
                    <dd className="rs-row rs-step" data-ticked="false" key={i}>
                      <h3 className="rs-step__title"><span className="rs-step__n" aria-hidden>0{i + 1}</span>{steps[i].title}</h3>
                      <p className="rs-step__copy">{steps[i].copy}</p>
                      <Tick i={i} />
                    </dd>
                  ))}
                </div>
              ))}
            </dl>

            <h3 className="rs-label">{inclusionsLabel}</h3>
            <ul className="rs-list">
              {inclusions.map((text, i) => (
                <li className="rs-row rs-item" data-ticked="false" key={text}>
                  <Tick i={i + 2} />
                  <span>{bind(text)}</span>
                </li>
              ))}
            </ul>

            <div className="rs-stamp" aria-hidden>
              <span className="rs-stamp__ink">All taken<br />care of</span>
            </div>

            <div className="rs-foot">
              <p className="rs-foot__note">{bind(pricingNote)}</p>
              <CtaButton href={homeAnchor("book", pathname)}>Get a quote</CtaButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

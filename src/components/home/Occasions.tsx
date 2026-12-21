"use client";
import "@/styles/oc.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import RackTitle from "@/components/ui/RackTitle";
import CtaButton from "@/components/ui/CtaButton";
import LitFrame from "@/components/ui/LitFrame";
import SmartLink from "@/components/ui/SmartLink";
import { occasions, occasionsTitle, type OccasionSlug } from "@/lib/content";
import { asset, clips, type VideoAsset } from "@/lib/media";
import { CUES } from "@/lib/cues";
import { bookHref, occasionHref } from "@/lib/links";
import { setCue } from "@/lib/stage";
import { gsap, ScrollTrigger } from "@/lib/motion";

// Clean footage only (spec §3). The 18th-birthday reel DYymkzxIMfi has a burned-in caption (and poster) for its
// first 4.4 s, so Birthdays plays the reel's clean tail, which the media pipeline cut as mPrintsPile.
const CLIP: Record<OccasionSlug, VideoAsset> = {
  corporate: clips.corpScanpan,
  weddings: clips.wedSam2,
  birthdays: clips.mPrintsPile,
  "private-and-galas": clips.galaExpo,
};

// "Perfect for / every occasion", the last word in the serif
const words = occasionsTitle.split(" ");
const TITLE = [words.slice(0, -2).join(" "), <>{words.at(-2)} <em className="t-serif">{words.at(-1)}</em></>];
const pad = (n: number) => String(n).padStart(2, "0");
const calm = () => document.documentElement.dataset.tier === "calm";

/**
 * Scene 6 (spec §7.6): four nights set like a theatre billing block. The row under the middle of the screen (or under
 * the mouse, or holding keyboard focus) is lit and relights the room in its palette; the rest stand unlit.
 * Phones: each row has its own lit frame. Desktop: one sticky frame irises to the focused row's clip.
 */
export default function Occasions() {
  const root = useRef<HTMLElement>(null);
  const shown = useRef(-1);
  const intent = useRef<{ i: number; t: number } | null>(null);
  // -1: nothing is lit until the scene reaches the middle line, so row 01 gets its own lighting moment
  const [focus, setFocus] = useState(-1);
  // which frames carry the morph names: never two of one name mounted at once (desktop known only after mount)
  const [desk, setDesk] = useState(false);

  const show = (i: number) => {
    if (shown.current === i) return;
    shown.current = i;
    setFocus(i);
  };
  const pick = (i: number) => {
    show(i);
    if (!calm()) setCue(occasions[i].cue);
  };
  // hover intent: a mouse sweeping across the rows shouldn't fire an iris at every row it crosses
  const cancel = () => {
    if (intent.current) clearTimeout(intent.current.t);
    intent.current = null;
  };
  const hover = (i: number) => {
    if (intent.current?.i === i || calm()) return;
    cancel();
    intent.current = { i, t: window.setTimeout(() => ((intent.current = null), pick(i)), 120) };
  };

  useEffect(() => {
    const el = root.current!;
    const rows = [...el.querySelectorAll<HTMLElement>(".oc-row")];
    const mq = matchMedia("(min-width: 900px)");
    const layout = () => setDesk(mq.matches);
    layout();
    mq.addEventListener("change", layout);

    // the same middle line the CueObserver relights on; rows touch, so the line is always inside one of them.
    // Scrolling focus onto a row drops any hover still waiting out its intent.
    const mid = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && (cancel(), show(rows.indexOf(e.target as HTMLElement)))),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    // rows rack in once; a data attribute, since React rewrites the row's className whenever focus moves
    let cold = true;
    const arrive = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          (e.target as HTMLElement).dataset.in = "";
          arrive.unobserve(e.target);
          // desktop: fetch every stage poster as the scene arrives (they're lazy and hidden until their turn),
          // so the sticky frame never irises open onto black
          if (cold && mq.matches) {
            cold = false;
            for (const c of Object.values(CLIP)) new Image().src = asset(c.poster);
          }
        }),
      { rootMargin: "0px 0px -12% 0px" },
    );
    rows.forEach((r) => (mid.observe(r), arrive.observe(r)));

    // each row's rule draws across while that row holds the middle of the screen
    const ctx = gsap.context(() => {
      if (calm()) return;
      for (const r of rows)
        gsap.fromTo(r.querySelector(".oc-row__fill"), { scaleX: 0 }, {
          scaleX: 1, ease: "none", scrollTrigger: { trigger: r, start: "top center", end: "bottom center", scrub: 0.4 },
        });
    }, el);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      mq.removeEventListener("change", layout);
      mid.disconnect();
      arrive.disconnect();
      ctx.revert();
      cancel();
    };
  }, []);

  const on = Math.max(focus, 0); // the sticky frame opens on row 01 before any row is lit
  const now = occasions[on];
  return (
    <section ref={root} id="occasions" className="u-section oc" data-cue="dim" aria-labelledby="oc-title">
      <div className="u-wrap">
        <header className="oc__head">
          <p className="t-label oc__label">CUE 05 · Four nights</p>
          <RackTitle id="oc-title" className="oc__title t-display" lines={TITLE} />
        </header>

        <div className="oc__body">
          <div className="oc-rows">
            {occasions.map((o, i) => (
              <article
                key={o.slug}
                className={`oc-row${i === focus ? " is-focus" : ""}`}
                data-cue={o.cue}
                style={{ "--oc": CUES[o.cue].a } as CSSProperties}
                // Safari fires zero-movement pointermoves as content scrolls under a resting cursor: not hover intent
                onPointerMove={(e) => e.pointerType === "mouse" && (e.movementX || e.movementY) && hover(i)}
                onPointerLeave={cancel}
                onFocus={() => pick(i)}
              >
                <div className="oc-row__meta" aria-hidden>
                  <span className="oc-row__n">{o.n}</span>
                  <span className="oc-row__rule"><i className="oc-row__fill" /></span>
                </div>
                <RackTitle
                  as="h3"
                  className="oc-row__title t-display"
                  lines={[<SmartLink key="t" href={occasionHref(o)} className="oc-row__link">{o.title}</SmartLink>]}
                />
                <p className="oc-row__sub t-label oc-in" style={{ "--k": 0 } as CSSProperties}>{o.subtitle}</p>
                <p className="oc-row__copy oc-in" style={{ "--k": 1 } as CSSProperties}>{o.copy}</p>
                <div className="oc-row__media oc-in" style={{ "--k": 2 } as CSSProperties}>
                  <LitFrame media={CLIP[o.slug]} glow={CUES[o.cue].a} vtName={desk ? undefined : `occ-${o.slug}`}>
                    <span className="oc-row__dim" aria-hidden />
                  </LitFrame>
                </div>
                <div className="oc-row__ctas oc-in" style={{ "--k": 3 } as CSSProperties}>
                  {o.live && <CtaButton href={occasionHref(o)} size="sm">Explore<span className="u-sr"> {o.title}</span></CtaButton>}
                  <CtaButton href={bookHref(o.slug)} variant="ghost" size="sm">Book now<span className="u-sr"> {o.title}</span></CtaButton>
                </div>
              </article>
            ))}
          </div>

          <div className="oc-stage">
            <div className="oc-stage__frames">
              {occasions.map((o, i) => (
                <div key={o.slug} className={`oc-stage__item${i === on ? " is-on" : ""}`} data-slug={o.slug}>
                  <LitFrame media={CLIP[o.slug]} glow={CUES[o.cue].a} vtName={desk ? `occ-${o.slug}` : undefined}>
                    <span className="oc-stage__flash" aria-hidden />
                  </LitFrame>
                </div>
              ))}
            </div>
            <p className="oc-stage__cap t-label" aria-hidden>
              <span key={on} className="oc-stage__now">Now showing · {now.title}</span>
              <span>{now.n} / {pad(occasions.length)}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

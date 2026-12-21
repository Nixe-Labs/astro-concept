"use client";
import "@/styles/hr.css";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import RackTitle from "@/components/ui/RackTitle";
import CtaButton from "@/components/ui/CtaButton";
import GoogleBadge from "@/components/ui/GoogleBadge";
import LazyVideo from "@/components/ui/LazyVideo";
import { hero } from "@/lib/content";
import { asset, clips } from "@/lib/media";
import { homeAnchor } from "@/lib/links";
import { EASE, gsap, isFinePointer } from "@/lib/motion";
import { useStage, useTier } from "@/lib/stage";
import { createHeroLights, type HeroLights } from "./heroLights";

// "The future of" / "capturing", straight from their title
const cut = hero.title.lastIndexOf(" ");
const LINE_1 = hero.title.slice(0, cut);
const LINE_2 = hero.title.slice(cut + 1);

// heroPortrait's hard cuts, in frames at 24 fps (task-2 cut list): shots 2–6 start here
const CUTS = [59, 95, 150, 196, 252];

const TC_START = 12 * 25 + 5; // 00:00:12:05, in frames at 25 fps
const timecode = (f: number) => {
  const s = Math.floor(f / 25);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, f % 25].map((n) => String(n).padStart(2, "0")).join(":");
};

// the follow-spot's own slow Lissajous wander (0–1 across / down), kept around the faces in the footage (cy: their
// height, higher on portrait where hr.css lifts them above the words)
const TAU = Math.PI * 2;
const wander = (t: number, cy: number) => ({
  x: 0.5 + 0.24 * Math.sin((TAU * t) / 21 + 0.6) + 0.05 * Math.sin((TAU * t) / 7.3),
  y: cy + 0.12 * Math.sin((TAU * t) / 15.5 + 1.9) + 0.03 * Math.sin((TAU * t) / 5.1),
});

const UNDEVELOPED = "brightness(2.2) contrast(0.55) saturate(0)";

/** Scene 2 (spec §7.2): the night has started. Full-bleed footage, stage light through haze, a follow-spot. */
export default function Hero() {
  const pathname = usePathname();
  const tier = useTier();
  const root = useRef<HTMLElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const dark = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const tc = useRef<HTMLSpanElement>(null);
  const lights = useRef<HeroLights | null>(null);
  const spotAt = useRef({ x: 0.62, y: 0.4 });
  const box = useRef({ x: 0, y: 0, w: 1, h: 1 }); // the hero in page coordinates, so aiming reads no layout
  const struck = useRef(false);
  const [on, setOn] = useState(false);
  const [gl, setGl] = useState(false);
  const [orient, setOrient] = useState<"portrait" | "landscape" | null>(null);

  // only the clip this screen shows may load and play
  useEffect(() => {
    const mq = matchMedia("(orientation: portrait)");
    const sync = () => setOrient(mq.matches ? "portrait" : "landscape");
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // portrait framing (hr.css lifts each shot until its faces clear the words): measure how high the words reach, and
  // say which shot the playing frame belongs to. The resize read also keeps the hero's page box for aiming the spot
  // (shortcut: refreshed only on resize, so content inserted above the hero would skew aiming; it is the first block).
  useEffect(() => {
    const el = root.current, words = body.current, m = media.current;
    const v = m?.querySelector<HTMLVideoElement>(".hr-video--p video");
    if (!el || !words || !m || !v) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect(), reach = r.height - words.offsetTop;
      box.current = { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
      el.style.setProperty("--hr-reach", `${reach}px`);
    });
    ro.observe(el);
    ro.observe(words);
    let id = 0;
    const frame: VideoFrameRequestCallback = (_, { mediaTime }) => {
      const f = Math.round(mediaTime * 24);
      const shot = String(1 + CUTS.filter((c) => f >= c).length);
      if (m.dataset.shot !== shot) m.dataset.shot = shot;
      id = v.requestVideoFrameCallback(frame);
    };
    // shortcut: without requestVideoFrameCallback (Firefox < 132) every shot keeps shot 1's lift; a heroPortrait re-cut
    // with each shot's faces placed high (the shared request) would frame them everywhere
    if ("requestVideoFrameCallback" in v) id = v.requestVideoFrameCallback(frame);
    return () => {
      ro.disconnect();
      if (id) v.cancelVideoFrameCallback(id);
    };
  }, []);

  // entrance, under the intro's decaying flash (or at once on pages without it): develop, rack focus, the rest
  useEffect(() => {
    if (document.documentElement.dataset.tier === "calm") {
      setOn(true);
      return;
    }
    let fired = false;
    const ctx = gsap.context(() => {});
    const develop = () => {
      if (fired) return;
      fired = true;
      setOn(true);
      ctx.add(() =>
        gsap.fromTo(room.current, { filter: UNDEVELOPED }, {
          filter: "brightness(1) contrast(1) saturate(1)", duration: 1.4, ease: EASE.out, clearProps: "filter",
        }),
      );
      struck.current = true;
      lights.current?.start();
    };
    if (useStage.getState().intro === "done") develop();
    const unsub = useStage.subscribe((s) => s.intro === "done" && develop());
    const late = setTimeout(() => useStage.getState().intro === "pending" && develop(), 700);
    return () => {
      unsub();
      clearTimeout(late);
      ctx.revert();
    };
  }, []);

  // full tier: the WebGL light; anything else (or a failed init) keeps the CSS beams
  useEffect(() => {
    const host = slot.current;
    if (tier !== "full" || !host) return;
    const l = createHeroLights(host, () => {
      l?.destroy();
      lights.current = null;
      setGl(false);
    });
    if (!l) return;
    lights.current = l;
    l.aim(spotAt.current.x, spotAt.current.y);
    if (struck.current) l.start();
    setGl(true);
    return () => {
      l.destroy();
      lights.current = null;
      setGl(false);
    };
  }, [tier]);

  // the follow-spot (wanders, follows a finger or the cursor, a tap aims it) and the REC timecode
  useEffect(() => {
    const el = root.current, beam = spot.current, clock = tc.current, m = media.current;
    if (!el || !beam || !clock || !m) return;
    const pos = spotAt.current;
    // it opens on Astro: where the robot's head is in the first shot of each cut (portrait: less hr.css's lift)
    const portrait = matchMedia("(orientation: portrait)").matches; // read once: a rotation keeps the wander height
    const lift = new DOMMatrixReadOnly(getComputedStyle(m).transform).m42 / el.clientHeight;
    Object.assign(pos, portrait ? { x: 0.68, y: 0.42 + lift } : { x: 0.62, y: 0.3 });
    let drawn = "";
    const draw = () => {
      const t = `translate3d(${pos.x * 50}%, ${pos.y * 50}%, 0)`;
      if (t === drawn) return;
      beam.style.transform = drawn = t;
      lights.current?.aim(pos.x, pos.y);
    };
    draw();
    if (document.documentElement.dataset.tier === "calm") return;

    const xTo = gsap.quickTo(pos, "x", { duration: 1.1, ease: "power3" });
    const yTo = gsap.quickTo(pos, "y", { duration: 1.1, ease: "power3" });
    let hold = performance.now() + 2600; // linger on Astro, then wander
    let t = 0, shown = -1;
    // page coordinates against the box kept on resize: no layout read per pointermove/touchmove
    const aim = (px: number, py: number, ms: number) => {
      const b = box.current;
      xTo(Math.min(1, Math.max(0, (px - b.x) / b.w)));
      yTo(Math.min(1, Math.max(0, (py - b.y) / b.h)));
      hold = performance.now() + ms;
    };
    const tick = (_time: number, dt: number) => {
      t += Math.min(dt, 100) / 1000;
      if (performance.now() > hold) {
        const w = wander(t, portrait ? 0.3 : 0.38);
        xTo(w.x);
        yTo(w.y);
      }
      draw();
      const f = TC_START + Math.floor(t * 25);
      if (f !== shown) clock.textContent = timecode((shown = f));
    };
    const down = (e: PointerEvent) => aim(e.pageX, e.pageY, 5000);
    const move = (e: PointerEvent) => e.pointerType === "mouse" && aim(e.pageX, e.pageY, 2200);
    // passive, so a finger dragging the spot still scrolls the page
    const drag = (e: TouchEvent) => e.touches[0] && aim(e.touches[0].pageX, e.touches[0].pageY, 4500);
    el.addEventListener("pointerdown", down);
    if (isFinePointer()) el.addEventListener("pointermove", move);
    el.addEventListener("touchmove", drag, { passive: true });

    // runs only while the hero is on screen (gsap's ticker already sleeps with the tab)
    let running = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === running) return;
      running = e.isIntersecting;
      if (running) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      gsap.ticker.remove(tick);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("touchmove", drag);
      gsap.killTweensOf(pos);
    };
  }, []);

  // scroll-out: the room pushes in and darkens, the words leave a little faster
  useEffect(() => {
    const el = root.current;
    if (!el || document.documentElement.dataset.tier === "calm") return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true, invalidateOnRefresh: true },
        })
        .to(room.current, { scale: 1.08 }, 0)
        .to(dark.current, { opacity: 0.72 }, 0)
        .to(body.current, { y: () => -0.2 * el.offsetHeight }, 0);
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={root}
      id="top"
      className={`u-section hr${on ? " is-on" : ""}${gl ? " has-gl" : ""}`}
      data-cue="indigo"
      aria-labelledby="hr-title"
    >
      {/* the poster is the LCP, and each orientation preloads only its own. As <link> tags React hoists them into the
          head (react-dom's preload() with high priority becomes an HTTP Link header, which a static export loses) */}
      <link rel="preload" as="image" href={asset(clips.heroPortrait.poster)} media="(orientation: portrait)" fetchPriority="high" />
      <link rel="preload" as="image" href={asset(clips.heroSquare.poster)} media="(orientation: landscape)" fetchPriority="high" />
      <div ref={room} className="hr-room">
        <div ref={media} className="hr-media">
          <LazyVideo asset={clips.heroPortrait} className="hr-video hr-video--p" autoPlay={orient === "portrait"} priority />
          <LazyVideo asset={clips.heroSquare} className="hr-video hr-video--l" autoPlay={orient === "landscape"} />
        </div>
        <div ref={spot} className="hr-spot" aria-hidden />
        <div className="hr-beams" aria-hidden>
          <i className="hr-beam hr-beam--l" />
          <i className="hr-beam hr-beam--r" />
        </div>
        <div ref={slot} className="hr-gl" aria-hidden />
        <div className="hr-shade" aria-hidden />
        <div ref={dark} className="hr-dark" aria-hidden />
      </div>

      <p className="hr-rec hr-rise" aria-hidden>
        <i className="hr-rec__dot" />
        REC <span ref={tc} className="hr-rec__tc">{timecode(TC_START)}</span>
      </p>

      <div ref={body} className="hr-body u-wrap">
        <div className="hr-head">
          <p className="hr-label t-label">Cue 01 · Doors open</p>
          <div className="hr-titlewrap">
            <span className="hr-glow" aria-hidden>{hero.accent}</span>
            <RackTitle
              as="h1"
              id="hr-title"
              className="hr-title t-display"
              play={on}
              delay={0.15}
              lines={[
                <span key="1" className="hr-l hr-l--1">{LINE_1} </span>,
                <span key="2" className="hr-l hr-l--2">{LINE_2} </span>,
                <em key="3" className="hr-l hr-l--3 t-serif">{hero.accent}</em>,
              ]}
            />
          </div>
        </div>
        <div className="hr-foot">
          <p className="hr-sub t-lead hr-rise">{hero.sub}</p>
          <div className="hr-ctas hr-rise">
            <CtaButton href={homeAnchor("book", pathname)}>{hero.primaryCta}</CtaButton>
            <CtaButton href="#floor" variant="ghost" icon="none">{hero.secondaryCta}</CtaButton>
          </div>
          <div className="hr-proof hr-rise">
            <GoogleBadge />
            <p className="hr-scroll" aria-hidden>
              Scroll<span className="hr-scroll__more"> — the night’s just starting</span>
              <i className="hr-scroll__line" />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

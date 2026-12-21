"use client";
import "@/styles/fs.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useDrag } from "@use-gesture/react";
import RackTitle from "@/components/ui/RackTitle";
import CtaButton from "@/components/ui/CtaButton";
import LazyVideo from "@/components/ui/LazyVideo";
import Lightbox from "@/components/ui/Lightbox";
import { Instagram, Play } from "@/components/ui/icons";
import { site } from "@/lib/content";
import { reels } from "@/lib/media";
import { gsap, isFinePointer } from "@/lib/motion";
import { sound } from "@/lib/sound";
import { useTier } from "@/lib/stage";

const REELS = Object.values(reels);
const N0 = 13; // edge-print number of the first frame: a roll already running ("12A ▸ 13 ▸ 13A")
const pad = (n: number) => String(n).padStart(2, "0");
// shortcut: the shell cursor re-aims only on pointermove, so its viewfinder would stay locked on the frame under the
// lightbox; one synthetic move re-aims it. Drop when Cursor re-checks its target after clicks (shared change request).
const reaim = (x: number, y: number) =>
  requestAnimationFrame(() =>
    document.elementFromPoint(x, y)?.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y, bubbles: true })),
  );

/**
 * Scene 8 (spec §7.8): their ten reels as posted, on a strip of 35 mm film over a lamp that shines through the
 * sprocket holes. Phones flick it natively (scroll-snap); a mouse drags and throws it, and the film leans with its
 * speed. The frame nearest the middle is in the gate: it and its neighbours play (full tier), the rest wait dimmed.
 * Any frame opens the Lightbox, with sound.
 */
export default function FilmStrip() {
  const root = useRef<HTMLElement>(null);
  const reel = useRef<HTMLDivElement>(null);
  const toss = useRef<gsap.core.Tween | null>(null);
  const tier = useTier();
  const [fine, setFine] = useState(false);
  const [focus, setFocus] = useState(0);
  const [count, setCount] = useState("01");
  const [drag, setDrag] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => setFine(isFinePointer()), []);

  // which frame is in the gate, and which are on screen (the counter); the film feeds in once when it arrives
  useEffect(() => {
    const el = reel.current!, sec = root.current!;
    const frames = [...el.querySelectorAll<HTMLElement>(".fs-frame")];
    let mids: number[] = [], half = 0, pic = 0, raf = 0, gate = -1;
    const update = () => {
      raf = 0;
      const l = el.scrollLeft, c = l + half;
      const g = mids.reduce((b, m, i) => (Math.abs(m - c) < Math.abs(mids[b] - c) ? i : b), 0);
      if (gate >= 0 && g !== gate) sound.tick(); // the projector counter clicks as each frame reaches the gate
      gate = g;
      setFocus(g);
      // the frames wholly on screen: on a phone just the one in the gate, on desktop the run from the title line on
      const seen = mids.flatMap((m, i) => (m - pic >= l - 1 && m + pic <= l + 2 * half + 1 ? [i] : []));
      const a = seen[0] ?? g, b = seen.at(-1) ?? g;
      setCount(a === b ? pad(a + 1) : `${pad(a + 1)}–${pad(b + 1)}`);
    };
    const measure = () => {
      mids = frames.map((f) => f.offsetLeft + f.offsetWidth / 2);
      half = el.clientWidth / 2;
      pic = frames[0].querySelector<HTMLElement>(".fs-frame__img")!.offsetWidth / 2;
      update();
    };
    const onScroll = () => (raf ||= requestAnimationFrame(update));
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        sec.dataset.in = "";
        io.disconnect();
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // desktop: the film leans with its speed, eased back upright. The loop wakes on scroll and sleeps once upright;
  // the position is read once per scroll event (drags and throws fire them too), never per frame.
  useEffect(() => {
    if (!fine || tier === "calm") return;
    const el = reel.current!, film = el.firstElementChild as HTMLElement;
    let x = el.scrollLeft, last = x, skew = 0, shown = "", awake = false;
    const tick = () => {
      const still = x === last;
      skew += (gsap.utils.clamp(-5, 5, (x - last) * 0.16) - skew) * 0.14;
      last = x;
      const s = Math.abs(skew) < 0.01 ? "0deg" : `${skew.toFixed(2)}deg`;
      if (s !== shown) film.style.setProperty("--skew", (shown = s));
      if (still && s === "0deg") {
        gsap.ticker.remove(tick);
        awake = false;
      }
    };
    const onScroll = () => {
      x = el.scrollLeft;
      if (!awake) gsap.ticker.add(tick);
      awake = true;
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      gsap.ticker.remove(tick);
      film.style.removeProperty("--skew");
    };
  }, [fine, tier]);

  // a throw in flight must not outlive the scene
  useEffect(() => () => {
    toss.current?.kill();
  }, []);

  // desktop: drag the film, throw it, and it settles with a frame on the title's line
  const bind = useDrag(
    ({ tap, last, movement: [mx], velocity: [vx], direction: [dx], memo }) => {
      const el = reel.current!;
      if (tap) return;
      if (memo === undefined) {
        toss.current?.kill();
        setDrag(true);
        memo = el.scrollLeft;
      }
      el.scrollLeft = memo - mx;
      if (last) {
        const frames = [...el.querySelectorAll<HTMLElement>(".fs-frame")];
        const max = el.scrollWidth - el.clientWidth;
        const aim = el.scrollLeft - dx * vx * 420;
        const to = frames
          .map((f) => Math.min(max, f.offsetLeft - frames[0].offsetLeft))
          .reduce((b, s) => (Math.abs(s - aim) < Math.abs(b - aim) ? s : b), 0);
        toss.current = gsap.to(el, {
          scrollLeft: to, duration: tier === "calm" ? 0.45 : 1.15, ease: "expo.out", onComplete: () => setDrag(false),
        });
      }
      return memo;
    },
    { axis: "x", filterTaps: true, enabled: fine, pointer: { keys: false } },
  );

  return (
    <section ref={root} id="reels" className="u-section fs" data-cue="neon" aria-labelledby="fs-title">
      <header className="fs__head u-wrap">
        <div>
          <p className="t-label fs__cue">CUE 07 · On the night</p>
          <RackTitle id="fs-title" className="t-display fs__title" lines={[<>On the <em className="t-serif">night</em></>]} />
        </div>
        <CtaButton href={site.instagram} variant="ghost" size="sm" className="fs__follow">
          <Instagram size={16} /> Follow {site.instagramHandle}
        </CtaButton>
      </header>

      <div className="fs__gate">
        {/* Lenis would claim any wheel with a vertical part; a sideways-leaning trackpad swipe belongs to the film */}
        <div ref={reel} className="fs__reel" data-lenis-prevent-horizontal {...bind()} onDragStart={(e) => e.preventDefault()}>
          <ul className="fs__film">
            {REELS.map((r, i) => {
              const n = N0 + i;
              return (
                <li
                  key={r.src} className={`fs-frame${i === focus ? " is-gate" : ""}`}
                  style={{ "--i": i, "--d": Math.min(Math.abs(i - focus), 3) } as CSSProperties}
                >
                  <p className="fs-frame__edge" aria-hidden>ASTRO 400 · {n - 1}A ▸ {n} ▸ {n}A</p>
                  {/* the viewfinder cursor lets go while the film is being dragged (it can't follow a moving frame) */}
                  <div className="fs-frame__img" data-cursor={drag ? undefined : "frame"}>
                    {/* the button below carries the reel's name, so the picture itself is hidden from screen readers */}
                    <div className="fs-frame__vid" aria-hidden>
                      <LazyVideo asset={r} autoPlay={open === null && Math.abs(i - focus) <= 1} />
                    </div>
                    <span className="fs-frame__shade" aria-hidden />
                    <span className="fs-frame__dev" aria-hidden />
                    <span className="fs-frame__time t-label" aria-hidden><Play size={9} /> 0:{pad(Math.round(r.duration))}</span>
                    <button
                      type="button" className="fs-frame__hit" aria-label={`Watch reel ${i + 1} of ${REELS.length}: ${r.alt}`}
                      onClick={(e) => {
                        e.currentTarget.focus({ preventScroll: true }); // Safari doesn't focus on click; the lightbox returns focus here
                        setOpen(i);
                        if (e.detail && fine) reaim(e.clientX, e.clientY);
                      }}
                    />
                  </div>
                  <p className="fs-frame__num" aria-hidden><b>{n}</b><i className="fs-frame__dx" /></p>
                </li>
              );
            })}
          </ul>
        </div>
        <i className="fs__fade fs__fade--l" aria-hidden />
        <i className="fs__fade fs__fade--r" aria-hidden />
      </div>

      <p className="fs__foot u-wrap t-label" aria-hidden>
        <span>
          <span className="fs__hint-touch">Swipe · tap for sound</span>
          <span className="fs__hint-fine">Drag the film · click a reel for sound</span>
        </span>
        <span className="fs__count">{count} / {pad(REELS.length)}</span>
      </p>

      <Lightbox items={REELS} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </section>
  );
}

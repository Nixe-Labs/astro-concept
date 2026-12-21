"use client";
import "@/styles/fs.css";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useDrag } from "@use-gesture/react";
import { asset, type ImageAsset, type VideoAsset } from "@/lib/media";
import { srcSetOf } from "@/lib/img";
import { gsap } from "@/lib/motion";
import { lockScroll } from "@/lib/scroll";
import { ArrowRight, Close, Play } from "./icons";

type Item = VideoAsset | ImageAsset;
interface Props { items: Item[]; index: number | null; onClose: () => void; onIndex: (i: number) => void }

const pad = (n: number) => String(n).padStart(2, "0");
const calm = () => document.documentElement.dataset.tier === "calm";
const icon = {
  width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6,
  strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
};
const Pause = () => <svg {...icon}><path d="M9 6v12M15 6v12" /></svg>;
const Speaker = ({ on }: { on: boolean }) => (
  <svg {...icon}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    <path d={on ? "M16 9a4 4 0 0 1 0 6M18.6 6.4a7.6 7.6 0 0 1 0 11.2" : "m16.5 9.5 5 5M21.5 9.5l-5 5"} />
  </svg>
);

/**
 * Full-screen viewer, shared by the film strip and the occasion galleries. The item sits large and centred, lighting
 * the dark room with a glow of itself. Videos play with sound (muted only if the browser refuses), a tap toggles
 * pause; swipe, the arrow keys or the buttons step through (wrapping); Esc, Close or a click outside closes.
 * `index === null` is closed. Focus is trapped inside and returns to whatever held it when the viewer opened, so
 * openers should be buttons that focus themselves on click (Safari doesn't); it also zooms out of that opener.
 */
export default function Lightbox(props: Props) {
  if (props.index === null || !props.items[props.index] || typeof document === "undefined") return null;
  return createPortal(<Viewer {...props} index={props.index} />, document.body);
}

function Viewer({ items, index, onClose, onIndex }: Props & { index: number }) {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLElement>(null);
  const dir = useRef(0);
  const closing = useRef(false);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const item = items[index];
  const video = "poster" in item;
  const n = items.length;

  const go = (d: number) => {
    dir.current = d;
    onIndex((index + d + n) % n);
  };
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    vid.current?.pause();
    gsap.to(root.current, { opacity: 0, duration: calm() ? 0.2 : 0.32, ease: "power2.out", onComplete: onClose });
    if (!calm()) gsap.to(frame.current, { scale: 0.96, duration: 0.32, ease: "power2.out" });
  };
  const toggle = () => {
    const v = vid.current;
    if (v?.paused) v.play().catch(() => setPaused(true));
    else v?.pause();
  };
  const toggleMute = () => {
    const v = vid.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted && v.paused) toggle(); // asking for sound also starts a reel the browser held back
  };

  // open: freeze the page, take focus, zoom out of the opener (calm: a plain fade); close: give it all back
  useLayoutEffect(() => {
    const a = document.activeElement;
    const opener = a instanceof HTMLElement && a !== document.body ? a : null;
    const els = [root.current!, frame.current!];
    lockScroll(true);
    root.current!.focus({ preventScroll: true });
    const ctx = gsap.context(() => {
      gsap.from(root.current, { opacity: 0, duration: calm() ? 0.25 : 0.45, ease: "power2.out" });
      if (calm()) return;
      const from = opener?.getBoundingClientRect();
      const to = frame.current!.getBoundingClientRect();
      const zoom = from?.width
        ? { x: from.left + from.width / 2 - (to.left + to.width / 2), y: from.top + from.height / 2 - (to.top + to.height / 2), scale: from.width / to.width }
        : { scale: 0.94 };
      gsap.from(frame.current, { ...zoom, duration: 0.9, ease: "expo.out" });
    });
    return () => {
      gsap.killTweensOf(els); // the slide, close and drag-return tweens live outside the context
      ctx.revert();
      lockScroll(false);
      opener?.focus({ preventScroll: true });
    };
  }, []);

  // each item: slide in from the side it came from, play with sound, run the progress bar
  useEffect(() => {
    if (dir.current) {
      gsap.fromTo(frame.current, { x: calm() ? 0 : dir.current * 56, opacity: 0 }, {
        x: 0, opacity: 1, duration: calm() ? 0.3 : 0.65, ease: "expo.out", overwrite: "auto",
      });
      dir.current = 0;
    }
    const v = vid.current;
    if (!v) return;
    v.muted = muted;
    setWaiting(true);
    v.play().catch((e: DOMException) => {
      if (v !== vid.current) return; // stepped on before it started: not this reel's problem
      if (e.name !== "NotAllowedError" || v.muted) return setPaused(true);
      // no sound without a gesture here: play muted and let the speaker button ask
      v.muted = true;
      setMuted(true);
      v.play().catch(() => setPaused(true));
    });
    let raf = 0;
    const tick = () => {
      if (bar.current && v.duration) bar.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
    // runs per item; `muted` is read as it stands when the item changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight" && n > 1) go(1);
      else if (e.key === "ArrowLeft" && n > 1) go(-1);
      else if (e.key === " " && video && !(e.target as Element).closest("button")) {
        e.preventDefault();
        toggle();
      } else if (e.key === "Tab") {
        // a full trap, independent of each browser's own Tab rules (Safari skips buttons by default)
        const f = [...root.current!.querySelectorAll<HTMLElement>("button")];
        const i = f.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        f[i < 0 ? (e.shiftKey ? f.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  // swipe between items (horizontal only); a tap on the picture toggles pause, a tap beside it closes
  const bind = useDrag(
    ({ tap, last, movement: [mx], swipe: [sx], event }) => {
      if (tap) {
        if (!frame.current?.contains(event.target as Node)) close();
        else if (video) toggle();
        return;
      }
      if (!last) return void gsap.set(frame.current, { x: mx, overwrite: "auto" }); // the finger wins over the opening zoom
      const d = sx ? -sx : Math.abs(mx) > 72 ? -Math.sign(mx) : 0;
      if (d && n > 1) go(d);
      else gsap.to(frame.current, { x: 0, duration: 0.5, ease: "expo.out" });
    },
    { axis: "x", filterTaps: true, pointer: { keys: false } },
  );

  return (
    <div
      // a name that stays put: the polite counter alone announces each step (a changing name was read out as well)
      ref={root} className="fs-lb" role="dialog" aria-modal="true" aria-label={items.every((it) => "poster" in it) ? "Reel viewer" : "Gallery"} tabIndex={-1}
      style={{ "--ar": `${item.w} / ${item.h}`, "--arn": item.w / item.h } as CSSProperties}
    >
      <div className="fs-lb__top">
        <p className="fs-lb__count" aria-live="polite">
          <b>{pad(index + 1)} / {pad(n)}</b> <span>{item.alt}</span>
        </p>
        <button type="button" className="fs-lb__btn" onClick={close} aria-label="Close"><Close /></button>
      </div>

      <div className="fs-lb__stage" {...bind()}>
        <div ref={frame} className="fs-lb__frame">
          {/* a photo's glow asks for the same srcset candidate as the photo itself: one download */}
          <img
            key={`glow-${index}`} className="fs-lb__glow" src={asset(video ? item.poster : item.src)} alt="" aria-hidden
            srcSet={video ? undefined : srcSetOf(item)} sizes={video ? undefined : "100vw"}
          />
          <div className={`fs-lb__box${video && waiting ? " is-waiting" : ""}`}>
            {/* the poster sits underneath (already cached by the opener), so the zoom never opens on black */}
            {video && <img key={`p-${index}`} src={asset(item.poster)} alt="" aria-hidden />}
            {video ? (
              <video
                key={item.src} ref={vid} src={asset(item.src)} poster={asset(item.poster)} playsInline loop preload="auto"
                aria-label={item.alt} onPlay={() => setPaused(false)} onPause={() => !closing.current && setPaused(true)}
                onWaiting={() => setWaiting(true)} onPlaying={() => setWaiting(false)}
              />
            ) : (
              <img key={item.src} src={asset(item.src)} srcSet={srcSetOf(item)} sizes="100vw" alt={item.alt} width={item.w} height={item.h} />
            )}
            {video && <span className="fs-lb__bar" aria-hidden><i ref={bar} /></span>}
            {video && paused && <span className="fs-lb__paused" aria-hidden><Play size={26} /></span>}
          </div>
        </div>
      </div>

      <div className="fs-lb__ctrl">
        {n > 1 && <button type="button" className="fs-lb__btn fs-lb__prev" onClick={() => go(-1)} aria-label="Previous"><ArrowRight /></button>}
        {video && (
          <>
            <button type="button" className="fs-lb__btn" onClick={toggle} aria-label={paused ? "Play" : "Pause"}>
              {paused ? <Play /> : <Pause />}
            </button>
            <button type="button" className="fs-lb__btn" onClick={toggleMute} aria-label="Mute" aria-pressed={muted}>
              <Speaker on={!muted} />
            </button>
          </>
        )}
        {n > 1 && <button type="button" className="fs-lb__btn" onClick={() => go(1)} aria-label="Next"><ArrowRight /></button>}
      </div>
    </div>
  );
}

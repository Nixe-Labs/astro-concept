"use client";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { asset, clips, reviewPhotos } from "@/lib/media";
import { gsap } from "@/lib/motion";
import { SheetFace, type Snap } from "./PrintSheet";

interface Props {
  /** bumps each time a print comes out: the phone offers to receive it */
  offer: number;
  /** the print on offer (calm: the finished print, already saved) */
  snap: Snap | null;
  calm: boolean;
  /** the print on the table, where the photo flies from */
  from: RefObject<HTMLElement | null>;
}

/** `thumb`: it leaves from the share card's thumbnail (the print itself is off screen) */
interface Flight { x: number; y: number; w: number; r: number; snap: Snap; thumb: boolean }

// the guest's camera roll: their event stills and three frames of their footage, three full rows
const ROLL = [...reviewPhotos.map((p) => p.src), clips.mDancers.poster, clips.mBrideGroom.poster, clips.mFamily.poster];

/** A guest's phone (no brand marks): a share card asks, Accept flies the print into its photo grid. */
export default function PhoneShare({ offer, snap, calm, from }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const fly = useRef<HTMLDivElement>(null);
  const asked = useRef(0);
  const [near, setNear] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [mode, setMode] = useState<"idle" | "ask" | "fly">("idle");
  const [saved, setSaved] = useState<Snap | null>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [toast, setToast] = useState(false);
  const tile = calm ? snap : saved;

  // it slides in as you scroll to it, print or not; the card waits until most of the phone is on screen
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= 0.2) setArrived(true);
      setNear(e.intersectionRatio >= 0.7);
    }, { threshold: [0.2, 0.7] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // each new print is offered once
  useEffect(() => {
    if (calm || !near || offer <= asked.current) return;
    const t = setTimeout(() => {
      asked.current = offer;
      setMode("ask");
    }, 650);
    return () => clearTimeout(t);
  }, [calm, near, offer]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(false), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const accept = () => {
    const print = from.current, card = thumb.current;
    if (!snap || !print || !card) return;
    // phones stack the print far above the phone, so the copy leaves from the card's thumbnail instead
    const p = print.getBoundingClientRect();
    const fromThumb = (Math.min(innerHeight, p.bottom) - Math.max(0, p.top)) / p.height < 0.5;
    const src = fromThumb ? card : print;
    const a = src.getBoundingClientRect();
    if (body.current?.contains(document.activeElement)) body.current.focus({ preventScroll: true });
    setMode("fly");
    setFlight({
      x: a.left + a.width / 2 - src.offsetWidth / 2,
      y: a.top + a.height / 2 - src.offsetHeight / 2,
      w: src.offsetWidth,
      r: fromThumb ? parseFloat(getComputedStyle(card).rotate) || 0 : Number(gsap.getProperty(print, "rotation")) || 0,
      snap,
      thumb: fromThumb,
    });
  };

  const decline = () => {
    if (body.current?.contains(document.activeElement)) body.current.focus({ preventScroll: true });
    setMode("idle");
  };

  // FLIP: the copy starts exactly over the print or the thumbnail (same size and tilt) and lands in the grid's next slot
  useLayoutEffect(() => {
    const el = fly.current, to = slot.current;
    if (!flight || !el || !to) return;
    const b = to.getBoundingClientRect();
    const dx = b.left + b.width / 2 - (flight.x + flight.w / 2);
    const dy = b.top + b.height / 2 - (flight.y + el.offsetHeight / 2);
    // a small arc: from the print, across first then down; from the thumbnail, aside first then settling in
    const [ex, ey] = flight.thumb ? ["power2.out", "power2.inOut"] : ["power2.inOut", "power3.in"];
    const ctx = gsap.context(() => {
      gsap.timeline({
        onComplete: () => {
          setSaved(flight.snap);
          setFlight(null);
          setMode("idle");
          setToast(true);
        },
      })
        .set(el, { rotation: flight.r })
        .to(el, { x: dx, duration: 0.95, ease: ex }, 0)
        .to(el, { y: dy, duration: 0.95, ease: ey }, 0)
        .to(el, { scale: b.width / flight.w, rotation: 0, duration: 0.95, ease: "power2.inOut" }, 0);
    });
    return () => ctx.revert();
  }, [flight]);

  return (
    <div ref={root} className={`pr-phone${arrived || calm ? " is-in" : ""}`} data-mode={mode}>
      <div ref={body} className="pr-phone__body" tabIndex={-1}>
        <div className="pr-phone__screen">
          <div className={`pr-phone__island${toast ? " is-toast" : ""}`}>
            {/* only while it shows, so every save is announced and calm announces nothing on load */}
            <span className="pr-phone__toast" role="status">
              {toast && (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                  Saved
                </>
              )}
            </span>
          </div>
          <div className="pr-phone__grid" aria-hidden>
            {ROLL.map((src) => (
              <img key={src} className="pr-phone__tile" src={asset(src)} alt="" loading="lazy" decoding="async" />
            ))}
            <div ref={slot} className="pr-phone__tile pr-phone__new">{tile && <SheetFace {...tile} mini />}</div>
          </div>
          <i className="pr-phone__dim" aria-hidden />
          <div className="pr-share" inert={mode !== "ask"}>
            <div ref={thumb} className={`pr-share__thumb${flight?.thumb ? " is-gone" : ""}`} aria-hidden>{snap && <SheetFace {...snap} mini />}</div>
            <p className="pr-share__t"><b>Astro</b> would like to share a photo</p>
            <div className="pr-share__btns">
              <button type="button" className="pr-share__b" onClick={decline}>Decline</button>
              <button type="button" className="pr-share__b pr-share__b--ok" onClick={accept}>Accept</button>
            </div>
          </div>
        </div>
      </div>
      {flight &&
        createPortal(
          <div ref={fly} className="pr-fly" style={{ left: flight.x, top: flight.y, width: flight.w }} aria-hidden>
            <SheetFace {...flight.snap} mini />
          </div>,
          document.body,
        )}
    </div>
  );
}

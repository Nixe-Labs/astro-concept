"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { asset, printSets } from "@/lib/media";
import { Mark, type Preset } from "./PrintSheet";

interface Props {
  names: string;
  date: string;
  preset: Preset;
  /** 3, 2, 1 while counting down; 0 otherwise */
  count: number;
  /** bumps at the flash: the screen shows the four shots of the burst */
  shot: number;
  busy: boolean;
  onStart: () => void;
}

/**
 * A lit replica of Astro's portrait touchscreen (their real layout: coloured LED edge, the logo mark, the event's
 * names, "TOUCH TO START"), with the camera and lamps above it.
 */
export default function WelcomeScreen({ names, date, preset, count, shot, busy, onStart }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [burst, setBurst] = useState(false);

  useEffect(() => {
    if (!shot) return;
    setBurst(true);
    const t = setTimeout(() => setBurst(false), 1700);
    return () => clearTimeout(t);
  }, [shot]);

  // the LED spin and the button's pulse loop only while the screen is on screen
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => void el.classList.toggle("is-live", e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={root} className="pr-screen" data-preset={preset} data-mode={count ? "count" : burst ? "burst" : "idle"}>
      <div className="pr-screen__head" aria-hidden>
        <i className="pr-screen__lamp" />
        <i className="pr-screen__lens" />
        <i className="pr-screen__lamp" />
      </div>
      <div className="pr-screen__body">
        <i className="pr-screen__glow" aria-hidden />
        <div className="pr-screen__frame">
          <i className="pr-screen__led" aria-hidden />
          <div className="pr-screen__glass">
            <div className="pr-screen__ui" key={preset}>
              <Mark className="pr-screen__mark" />
              {preset === "corporate" ? (
                <span className="pr-screen__logo" aria-hidden>Your logo</span>
              ) : (
                <span className="pr-screen__hello" aria-hidden>Welcome</span>
              )}
              <p className="pr-screen__names" style={{ "--n": Math.max(names.length, 1) } as CSSProperties}>{names}</p>
              <p className="pr-screen__date">{date}</p>
              <button type="button" className="pr-screen__start" onClick={onStart} disabled={busy || burst} data-cursor="link">
                {/* their button's glyph: a finger tapping */}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M8.6 12.8V5a1.4 1.4 0 0 1 2.8 0v6.4M11.4 11v-.6a1.4 1.4 0 0 1 2.8 0v1.2M14.2 11.6v-.2a1.4 1.4 0 0 1 2.8 0v.8M17 12.4a1.2 1.2 0 0 1 2.4 0v3.1a5.5 5.5 0 0 1-5.5 5.5h-1.5a4.8 4.8 0 0 1-3.7-1.8l-3.5-4.1a1.35 1.35 0 0 1 2-1.8l1.4 1.5" />
                </svg>
                <span className="pr-screen__start-t"><span>Touch</span> <span>to start</span></span>
              </button>
            </div>
            <div className="pr-screen__count" aria-hidden>
              {count > 0 && (
                <span key={count} className="pr-screen__num">
                  <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" /></svg>
                  <b>{count}</b>
                </span>
              )}
            </div>
            <div className="pr-screen__burst" aria-hidden>
              {printSets[preset].map((c, i) => (
                <img key={c.src} src={asset(c.src)} alt="" style={{ "--i": i } as CSSProperties} loading="lazy" decoding="async" />
              ))}
              <span className="pr-screen__printing">Printing…</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

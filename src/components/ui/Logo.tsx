"use client";
import { useEffect, useRef } from "react";

/**
 * Their robot-head mark redrawn as SVG (+ wordmark), in the current ink: the shell takes currentColor, the face stays
 * black glass with a rim in the page colour, the eyes stay lit. With `blink`, the eyes close every 6–9 s.
 */
export default function Logo({ blink = false, word = true, className = "" }: { blink?: boolean; word?: boolean; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!blink || document.documentElement.dataset.tier === "calm") return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(() => {
        const el = ref.current;
        if (el && !document.hidden) {
          el.classList.add("is-blinking");
          setTimeout(() => el.classList.remove("is-blinking"), 220);
        }
        loop();
      }, 6000 + Math.random() * 3000);
    };
    loop();
    return () => clearTimeout(t);
  }, [blink]);

  return (
    <span ref={ref} className={`ui-logo ${className}`}>
      <svg className="ui-logo__mark" viewBox="0 0 64 64" aria-hidden>
        <rect x="4" y="25" width="10" height="17" rx="5" fill="currentColor" />
        <rect x="50" y="25" width="10" height="17" rx="5" fill="currentColor" />
        <path d="M32 6c14 0 22 10 22 24v4c0 14-9 24-22 24S10 48 10 34v-4C10 16 18 6 32 6z" fill="currentColor" />
        <rect x="14.6" y="20.6" width="34.8" height="27.8" rx="12.4" fill="#0b0b0c" stroke="var(--logo-rim, #f2f0eb)" strokeWidth="1.6" />
        <rect className="ui-logo__eye" x="22.3" y="28" width="6.2" height="12" rx="3.1" fill="#7ff3ff" />
        <rect className="ui-logo__eye" x="35.5" y="28" width="6.2" height="12" rx="3.1" fill="#7ff3ff" />
      </svg>
      {word && <span className="ui-logo__name">Astro</span>}
    </span>
  );
}

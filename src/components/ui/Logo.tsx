"use client";
import { useEffect, useRef } from "react";

/** Their robot-head mark redrawn as SVG (+ wordmark). With `blink`, the eyes close every 6–9 s. */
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
        <rect x="5" y="25" width="9.5" height="17" rx="4.75" fill="#EEF3F7" />
        <rect x="49.5" y="25" width="9.5" height="17" rx="4.75" fill="#EEF3F7" />
        <rect x="7.6" y="29" width="2.4" height="9" rx="1.2" fill="#07080B" />
        <rect x="54" y="29" width="2.4" height="9" rx="1.2" fill="#07080B" />
        <path d="M32 6c14 0 22 10 22 24v4c0 14-9 24-22 24S10 48 10 34v-4C10 16 18 6 32 6z" fill="#EEF3F7" />
        <path d="M27.6 6.2h8.8l-1.8 9.2h-5.2z" fill="#07080B" />
        <rect x="15.5" y="21.5" width="33" height="26" rx="11.5" fill="#07080B" />
        <rect className="ui-logo__eye" x="22.3" y="28" width="6.2" height="12" rx="3.1" fill="#A6E0FF" />
        <rect className="ui-logo__eye" x="35.5" y="28" width="6.2" height="12" rx="3.1" fill="#A6E0FF" />
      </svg>
      {word && (
        <span className="ui-logo__word">
          <span className="ui-logo__name">ASTRO</span>
          <span className="ui-logo__sub">ROBOT PHOTO BOOTHS</span>
        </span>
      )}
    </span>
  );
}

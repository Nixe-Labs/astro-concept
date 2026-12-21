"use client";
import { createElement, useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type Tag = "h1" | "h2" | "h3" | "p" | "div";

/**
 * The signature title entrance (spec §6, "rack focus"): each line rises out of a mask and pulls from blur to sharp.
 * By default it plays when scrolled into view; pass `play` to drive it yourself (e.g. after the intro).
 */
export default function RackTitle({
  as = "h2", lines, className = "", delay = 0, play, id,
}: { as?: Tag; lines: ReactNode[]; className?: string; delay?: number; play?: boolean; id?: string }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || play !== undefined) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.classList.add("is-in");
        io.disconnect();
      },
      { threshold: 0.3, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [play]);

  useEffect(() => {
    if (play === undefined || !ref.current) return;
    ref.current.classList.toggle("is-in", play);
  }, [play]);

  return createElement(
    as,
    { ref, id, className: `ui-rack ${className}`, style: { "--d": `${delay}s` } as CSSProperties },
    lines.map((line, i) => (
      <span key={i} className="ui-rack__line">
        <span className="ui-rack__inner" style={{ "--i": i } as CSSProperties}>{line}</span>
      </span>
    )),
  );
}

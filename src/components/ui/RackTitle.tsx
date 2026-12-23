"use client";
import { cloneElement, createElement, Fragment, isValidElement, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { draftTimes, textLength, wordTimes } from "@/lib/draft";

type Tag = "h1" | "h2" | "h3" | "p" | "div";

/**
 * A line as one ink per word: words wrap as whole words, so a line that wraps drafts row by row, each row behind its own
 * caret. An element keeps its words (an <em> wraps its own inks); `at` counts the line's characters to time each word.
 */
function inked(node: ReactNode, at: { n: number }, ink: (word: string, from: number) => ReactNode): ReactNode {
  if (node == null || typeof node === "boolean") return null;
  if (typeof node === "string" || typeof node === "number")
    return String(node).split(/(\s+)/).filter(Boolean).map((w) => {
      const from = at.n;
      at.n += w.length;
      return /^\s/.test(w) ? " " : ink(w, from);
    });
  if (Array.isArray(node)) return node.map((x, k) => <Fragment key={k}>{inked(x, at, ink)}</Fragment>);
  if (isValidElement<{ children?: ReactNode }>(node)) {
    const words = inked(node.props.children, at, ink);
    return node.type === Fragment ? words : cloneElement(node, undefined, words);
  }
  return node;
}

/**
 * Headlines are drafted, like nixe's: each line types in as outlined letters behind a thin caret, word by word, then
 * its words fill in, left to right (ui.css). It plays when scrolled into view, or when `play` turns true (`play={false}`
 * leaves the class to whoever owns it). The opening can instead write the outline itself (is-driven, --p per word) and
 * fill each word it has written (is-filled on the word's ink).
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

  const times = draftTimes(lines.map(textLength), delay);
  const s = (t: number) => `${+t.toFixed(3)}s`;
  return createElement(
    as,
    { ref, id, className: `ui-rack ${className}`, "data-spec": as.toUpperCase() }, // the X-ray view's spec tag
    lines.map((line, i) => {
      const length = textLength(line);
      return (
        <span key={i} className="ui-rack__line" style={{ "--g0": s(Math.max(0, times[i].t0 - 0.15)) } as CSSProperties}>
          {inked(line, { n: 0 }, (word, from) => {
            const t = wordTimes(times[i], length, from, word.length);
            return (
              <span key={from} className="ui-rack__ink" style={{ "--t0": s(t.t0), "--td": s(t.td), "--tf": s(t.tf) } as CSSProperties}>
                <span className="ui-rack__out" aria-hidden>{word}</span>
                <span className="ui-rack__fill">{word}</span>
                <span className="ui-rack__caret" aria-hidden />
              </span>
            );
          })}
        </span>
      );
    }),
  );
}

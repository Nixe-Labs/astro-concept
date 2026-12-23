"use client";
import "@/styles/xr.css";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { partLabels } from "@/lib/content";
import { drawAstro, type DrawOptions, type Part } from "@/lib/xray";

/** The ways Astro is drawn around the site. */
const VIEWS = {
  exploded: { yaw: 0.62, pitch: 0.2, explode: 1 },
  "three-quarter": { yaw: 0.55, pitch: 0.16 },
  book: { yaw: 0.25, pitch: 0.12, screen: "date" },
  setup: { yaw: 0.6, pitch: 0.18, dims: true },
  capture: { yaw: -0.45, pitch: 0.14, rays: true, screen: "frame" },
  print: { yaw: 0.5, pitch: 0.16, print: 1 },
} satisfies Record<string, DrawOptions>;
/** Which side each callout's words sit (the exploded view pushes the screen and slot to the right). */
const SIDE: Record<Part, -1 | 1> = { head: -1, screen: 1, slot: 1, base: -1 };
const PARTS = Object.keys(SIDE) as Part[];

/**
 * Astro as an X-ray line drawing (xray.ts: projected from the shape the live robot is built from). Lines facing away are
 * fainter; it draws itself in, stroke by stroke, the first time it's on screen. Callouts name four parts in their words.
 * Decorative: what it shows is in the words beside it. The lines are laid down in the browser only (in the page's HTML
 * they'd weigh it down); the box has its final shape from the start, so nothing moves when they arrive.
 */
export default function XrayAstro({ view, callouts = false, className = "" }: { view: keyof typeof VIEWS; callouts?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const d = useMemo(() => drawAstro(VIEWS[view]), [view]);
  const [here, setHere] = useState(false);
  useEffect(() => setHere(true), []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.classList.add("is-in");
      io.disconnect();
    }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const [x, y, w, h] = d.viewBox.split(" ").map(Number);
  const m = callouts ? w * 0.75 : 0; // room each side for the callouts' leaders and words
  const box = [x - m, y, w + 2 * m, h];
  const end = (p: Part) => Math.round(SIDE[p] < 0 ? x - m * 0.1 : x + w + m * 0.1);
  return (
    // with callouts the box takes the drawing's exact shape (the words are placed on it); without, a shared shape that
    // every drawing fits by its height, feet on the bottom, so drawings side by side match in size and line up
    <div ref={ref} className={`xr-astro ${className}`} style={callouts ? { aspectRatio: `${box[2]} / ${box[3]}` } : undefined} aria-hidden>
      <svg viewBox={box.map((n) => n.toFixed(1)).join(" ")} preserveAspectRatio={callouts ? undefined : "xMidYMax meet"}>
        {here && (
          <>
            <defs>
              <path id={`${id}f`} d={d.front} pathLength={d.reach.front} />
              <path id={`${id}b`} d={d.back} pathLength={d.reach.back} />
            </defs>
            <path className="xr-astro__guide" d={d.guide} />
            {/* each line twice: a wide faint copy for its glow, then the line */}
            <use href={`#${id}b`} className="xr-astro__back xr-astro__glow" />
            <use href={`#${id}b`} className="xr-astro__back" />
            <use href={`#${id}f`} className="xr-astro__front xr-astro__glow" />
            <use href={`#${id}f`} className="xr-astro__front" />
            {callouts && PARTS.map((p) => {
              const [ax, ay] = d.anchors[p].map(Math.round);
              return <path key={p} className="xr-astro__lead" d={`M${ax} ${ay}H${end(p)}M${ax - 7} ${ay}h14M${ax} ${ay - 7}v14`} />;
            })}
          </>
        )}
      </svg>
      {here && callouts && PARTS.map((p) => (
        <span
          key={p} className={`xr-astro__call xr-astro__call--${SIDE[p] < 0 ? "l" : "r"}`}
          style={{ left: `${((end(p) - box[0]) / box[2]) * 100}%`, top: `${((d.anchors[p][1] - box[1]) / box[3]) * 100}%` } as CSSProperties}
        >
          {partLabels[p]}
        </span>
      ))}
    </div>
  );
}

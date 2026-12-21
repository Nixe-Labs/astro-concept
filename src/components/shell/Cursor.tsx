"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, isFinePointer } from "@/lib/motion";
import { useTier } from "@/lib/stage";

const PAD = 6;

/**
 * Fine pointers only: a small ring that grows over links, and over photos/videos ([data-cursor="frame"]) becomes a
 * viewfinder whose corner brackets hunt and lock on like autofocus, then show "AF".
 */
export default function Cursor() {
  const tier = useTier();
  const [on, setOn] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => setOn(isFinePointer() && tier !== "calm"), [tier]);

  useEffect(() => {
    if (!on || !root.current) return;
    const el = root.current;
    const ring = el.querySelector<HTMLElement>(".sh-cursor__ring")!;
    const dot = el.querySelector<HTMLElement>(".sh-cursor__dot")!;
    const af = el.querySelector<HTMLElement>(".sh-cursor__af")!;
    const [tl, tr, bl, br] = [...el.querySelectorAll<HTMLElement>(".sh-cursor__b")];
    document.body.classList.add("has-cursor");

    const rx = gsap.quickTo(ring, "x", { duration: 0.45, ease: "power3" });
    const ry = gsap.quickTo(ring, "y", { duration: 0.45, ease: "power3" });
    const dx = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power2" });
    const dy = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power2" });

    let frame: Element | null = null;
    let lock: gsap.core.Timeline | null = null;
    const corners = (r: DOMRect, p: number) => [
      { x: r.left - p, y: r.top - p },
      { x: r.right + p - 20, y: r.top - p },
      { x: r.left - p, y: r.bottom + p - 20 },
      { x: r.right + p - 20, y: r.bottom + p - 20 },
    ];
    const place = (r: DOMRect, p: number, dur: number, tlx?: gsap.core.Timeline, at?: number) =>
      [tl, tr, bl, br].forEach((b, i) => {
        const c = corners(r, p)[i];
        if (tlx) tlx.to(b, { x: c.x, y: c.y, duration: dur, ease: "power3.out" }, at);
        else gsap.set(b, { x: c.x, y: c.y });
      });

    const lockOn = (target: Element) => {
      frame = target;
      el.classList.add("is-frame");
      lock?.kill();
      const r = target.getBoundingClientRect();
      lock = gsap.timeline();
      [tl, tr, bl, br].forEach((b) => lock!.to(b, { opacity: 1, duration: 0.2 }, 0));
      place(r, 22, 0.22, lock, 0); // hunt out…
      place(r, 2, 0.16, lock, 0.22); // …overshoot in…
      place(r, PAD, 0.24, lock, 0.38); // …and settle
      lock.set(af, { x: r.left - PAD + 2, y: r.top - PAD - 16 }, 0.5).to(af, { opacity: 1, duration: 0.25 }, 0.5);
    };
    const release = () => {
      frame = null;
      el.classList.remove("is-frame");
      lock?.kill();
      gsap.to([tl, tr, bl, br, af], { opacity: 0, duration: 0.25 });
    };

    const move = (e: PointerEvent) => {
      rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY);
      el.classList.remove("is-hidden");
      const t = e.target as Element | null;
      if (t?.closest("input, textarea, select")) el.classList.add("is-hidden");
      const f = t?.closest('[data-cursor="frame"]') ?? null;
      const link = t?.closest('a, button, [role="button"], label, [data-cursor="link"]');
      el.classList.toggle("is-link", !!link && !f);
      if (f && f !== frame) lockOn(f);
      else if (!f && frame) release();
    };
    const follow = () => {
      if (!frame) return;
      const r = frame.getBoundingClientRect();
      place(r, PAD, 0);
      gsap.set(af, { x: r.left - PAD + 2, y: r.top - PAD - 16 });
    };
    const leave = () => el.classList.add("is-hidden");

    addEventListener("pointermove", move, { passive: true });
    addEventListener("scroll", follow, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("scroll", follow);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.body.classList.remove("has-cursor");
      lock?.kill();
    };
  }, [on]);

  if (!on) return null;
  return (
    <div ref={root} className="sh-cursor is-hidden" aria-hidden>
      <span className="sh-cursor__ring" />
      <span className="sh-cursor__dot" />
      <span className="sh-cursor__b sh-cursor__b--tl" />
      <span className="sh-cursor__b sh-cursor__b--tr" />
      <span className="sh-cursor__b sh-cursor__b--bl" />
      <span className="sh-cursor__b sh-cursor__b--br" />
      <span className="sh-cursor__af"><i />AF</span>
    </div>
  );
}

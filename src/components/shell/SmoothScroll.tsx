"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger, isFinePointer } from "@/lib/motion";
import { getLenis, scrollToId, setLenis } from "@/lib/scroll";
import { useTier } from "@/lib/stage";

let popped = false; // back/forward keeps its scroll position
if (typeof window !== "undefined") addEventListener("popstate", () => (popped = true));

/** Lenis on fine pointers (not calm); native scrolling on touch. Keeps ScrollTrigger in step. */
export default function SmoothScroll() {
  const tier = useTier();
  const pathname = usePathname();

  useEffect(() => {
    if (!isFinePointer() || tier === "calm") return;
    // lerp glides between wheel notches; `anchors` makes same-page "#id" links smooth too
    const lenis = new Lenis({ lerp: 0.085, anchors: true });
    setLenis(lenis);
    // headlines run wider the faster the page moves (globals.css --wd), and spring back when it stops
    const root = document.documentElement;
    let wd = 100;
    lenis.on("scroll", (l: Lenis) => {
      ScrollTrigger.update();
      const next = Math.round(100 + Math.min(Math.abs(l.velocity) * 0.45, 20));
      if (next !== wd) root.style.setProperty("--wd", `${(wd = next)}%`);
    });
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      root.style.removeProperty("--wd");
      lenis.destroy();
      setLenis(null);
    };
  }, [tier]);

  // a page change lands at the top (unless on an anchor or by Back/Forward) before the iris captures the new page;
  // instantly, since a smooth scroll loses to the transition. Touch has no Lenis, so the window does it.
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (location.hash || popped) return;
    const l = getLenis();
    if (l) l.scrollTo(0, { immediate: true });
    else window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  // a new page starts at the top (unless it was opened on an anchor), and scenes re-measure
  useEffect(() => {
    const hash = location.hash.slice(1); // every id on the site is a plain slug
    if (!hash && !popped) getLenis()?.scrollTo(0, { immediate: true });
    popped = false;
    // pins set up as scenes mount push an anchor down the page: hold it in place until the visitor takes over
    const anchor = () => scrollToId(hash, true);
    const release = () => {
      ScrollTrigger.removeEventListener("refresh", anchor);
      ["wheel", "touchstart", "keydown"].forEach((e) => removeEventListener(e, release));
    };
    if (hash) {
      ScrollTrigger.addEventListener("refresh", anchor);
      ["wheel", "touchstart", "keydown"].forEach((e) => addEventListener(e, release, { passive: true }));
    }
    const t = setTimeout(() => ScrollTrigger.refresh(), 350);
    // the web font swapping in reflows the text: re-measure (which also re-holds an anchor)
    let live = true;
    document.fonts?.ready.then(() => live && ScrollTrigger.refresh());
    const done = setTimeout(release, 5000);
    return () => {
      live = false;
      clearTimeout(t);
      clearTimeout(done);
      release();
    };
  }, [pathname]);

  return null;
}

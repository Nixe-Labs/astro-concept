"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger, isFinePointer } from "@/lib/motion";
import { getLenis, setLenis } from "@/lib/scroll";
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
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, [tier]);

  // a new page starts at the top (unless it was opened on an anchor), and scenes re-measure
  useEffect(() => {
    if (!location.hash && !popped) getLenis()?.scrollTo(0, { immediate: true });
    popped = false;
    const t = setTimeout(() => ScrollTrigger.refresh(), 350);
    return () => clearTimeout(t);
  }, [pathname]);

  return null;
}

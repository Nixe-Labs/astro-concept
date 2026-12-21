"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/motion";
import { registerFlash } from "@/lib/flash";
import { sound } from "@/lib/sound";

/** Renders the camera flash (spec §6): white in ~50 ms, out over ~750 ms; calm users get a soft dip instead. */
export default function FlashLayer() {
  const white = useRef<HTMLDivElement>(null);
  const streak = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerFlash(
      (o) =>
        new Promise<void>((resolve) => {
          const calm = document.documentElement.dataset.tier === "calm";
          const peak = calm ? 0.18 : (o.strength ?? 1);
          sound.shutter();
          if (!calm && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(10); // an automatic flash can't buzz
          const tl = gsap.timeline();
          tl.set(white.current, { opacity: 0 })
            .to(white.current, { opacity: peak, duration: calm ? 0.25 : 0.05, ease: "none", onComplete: resolve })
            .to(white.current, { opacity: 0, duration: calm ? 0.5 : 0.75, ease: "expo.out" }, "+=0.04");
          if (o.streak && !calm)
            tl.fromTo(streak.current, { opacity: 0, scaleX: 0.15 }, { opacity: 1, scaleX: 1, duration: 0.12, ease: "power2.out" }, 0)
              .to(streak.current, { opacity: 0, scaleX: 1.35, duration: 0.95, ease: "expo.out" }, 0.14);
        }),
    );
    return () => registerFlash(null);
  }, []);

  return (
    <>
      <div ref={white} className="sh-flash" aria-hidden />
      <div ref={streak} className="sh-streak" aria-hidden />
    </>
  );
}

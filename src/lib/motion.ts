// GSAP set up once for the whole site. Import gsap/ScrollTrigger from here, never directly.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  // the iOS toolbar collapsing must not re-measure pinned scenes mid-scroll
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export { gsap, ScrollTrigger };

/** Easing tokens (spec §6). CSS has the same curves as --ease-out / --ease-inout / --ease-soft. */
export const EASE = {
  out: "expo.out",
  inOut: "power4.inOut",
  soft: "power2.inOut",
  flash: "expo.out",
} as const;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export const isFinePointer = () =>
  typeof window !== "undefined" && matchMedia("(hover: hover) and (pointer: fine)").matches;

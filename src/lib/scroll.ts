// Shared scroll control: Lenis on fine pointers (set by <SmoothScroll/>), native elsewhere.
import type Lenis from "lenis";

let lenis: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
  lenis = l;
};
export const getLenis = () => lenis;

/** Smooth-scroll to an element id ("book", not "#book"), or the top with null. */
export function scrollToId(id: string | null, immediate = false) {
  const el = id ? document.getElementById(id) : null;
  if (id && !el) return;
  const calm = document.documentElement.dataset.tier === "calm";
  if (lenis) lenis.scrollTo(el ?? 0, { duration: immediate ? 0 : 1.6, immediate });
  else if (el) el.scrollIntoView({ behavior: immediate || calm ? "auto" : "smooth" });
  else window.scrollTo({ top: 0, behavior: immediate || calm ? "auto" : "smooth" });
}

/** Freeze page scrolling (menus, lightbox). */
export function lockScroll(locked: boolean) {
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
  document.documentElement.classList.toggle("is-locked", locked);
}

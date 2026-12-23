"use client";
import "@/styles/in.css";
import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "@/lib/motion";
import { isPortrait, live, rig, ROLL, screenX, toHero, worldXAt } from "@/lib/rig";
import { lockScroll } from "@/lib/scroll";
import { INTRO_KEY } from "@/lib/session";
import { useStage, useTierReady } from "@/lib/stage";

const SKIPS = ["pointerdown", "wheel", "touchmove", "keydown"] as const;
const SCROLL_KEYS = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);
// a tap, wheel or key from first paint, before hydration, is noted for the mount to act on
const EARLY_SKIP = `(function(){var d=document.documentElement;if(d.dataset.intro==="1")${JSON.stringify(SKIPS)}.forEach(function(t){addEventListener(t,function(){d.dataset.introSkip="1"},{once:true,passive:true,capture:true})})})()`;
const WAIT = 2500; // ms the 3D scene gets to draw its first frame; any later and Astro is simply in place
const CAP = 7000; // ms after which the page is handed back, whatever happened

// An unmount mid-opening hands over on the next tick; StrictMode's dev remount comes first and cancels it.
let handOverLater = 0;

/**
 * The opening (spec: astro-3d-redesign, "Astro rolls in"): the bright studio, empty; Astro rolls in from the left,
 * turned the way it's going, and the headline is drafted in its wake (each line's outline reaches Astro's trailing edge
 * on screen). It turns to face you and smiles at its spot, the lines it didn't reach finish typing, the words fill in,
 * and the rest of the hero fades up. Any tap, wheel or key skips to the end. Where the 3D is late or a still, Astro is
 * simply there and the headline drafts in on its own (RackTitle).
 */
export default function Opening() {
  const run = useRef<{ end: (e?: Event) => void; roll: () => void } | null>(null);
  const scene = useStage((s) => s.scene);
  const tierReady = useTierReady();

  useLayoutEffect(() => {
    clearTimeout(handOverLater);
    const html = document.documentElement;
    const handOver = () => {
      html.dataset.intro = "0"; // in.css lets the page scroll and brings the header back
      lockScroll(false);
      useStage.setState({ intro: "done" });
    };
    if (html.dataset.intro !== "1") {
      useStage.setState({ intro: "done" });
      return;
    }

    useStage.setState({ intro: "playing" });
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {}
    lockScroll(true);
    // the lit studio on the hero shot; Astro waits just off-screen to the left, turned the way it will roll
    const tall = isPortrait();
    const box = document.querySelector(".st-canvas")?.getBoundingClientRect();
    const w = box?.width || innerWidth, h = box?.height || innerHeight;
    toHero();
    Object.assign(rig, { dance: 0, turn: ROLL.turn, glide: worldXAt(-40, w, h, tall) - ROLL.half });
    live.primed = false;

    const title = document.getElementById("st-hero-t");
    const inks = [...(title?.querySelectorAll<HTMLElement>(".ui-rack__ink") ?? [])];
    const done = inks.map(() => 0); // how much of each word is written, 0 → 1; it never goes back
    const write = (i: number, p: number) => {
      done[i] = Math.max(done[i], Math.min(1, p));
      inks[i].style.setProperty("--p", String(done[i]));
      inks[i].style.setProperty("--c", done[i] > 0 && done[i] < 1 ? "1" : "0"); // the caret shows while it types
      if (done[i] === 1) inks[i].classList.add("is-filled"); // written: it fills in
    };

    let ended = false;
    let tl: gsap.core.Timeline | null = null;
    let follow: (() => void) | null = null;
    const wait = setTimeout(() => end(), WAIT);
    const cap = setTimeout(() => end(), CAP);
    const onSkip = (e: Event) => {
      // the wheel, swipe or scroll key that skips must not also scroll the page it hands back (nor reach Lenis)
      if (e.type === "wheel" || e.type === "touchmove" || SCROLL_KEYS.has((e as KeyboardEvent).key)) {
        e.preventDefault();
        e.stopPropagation();
      }
      end(e);
    };
    const stop = () => {
      clearTimeout(wait);
      clearTimeout(cap);
      SKIPS.forEach((e) => removeEventListener(e, onSkip, true));
      if (follow) gsap.ticker.remove(follow);
    };

    function end(skippedBy?: Event) {
      if (ended) return;
      ended = true;
      stop();
      tl?.kill();
      // the tap that skipped must not press whatever it landed on: its click is swallowed, waited for until half a
      // second after the pointer comes up (a busy page can be slow to deliver it; a drag never sends one)
      if (skippedBy?.type === "pointerdown") {
        const swallow = (e: Event) => (e.preventDefault(), e.stopPropagation());
        const release = () => setTimeout(() => removeEventListener("click", swallow, true), 500);
        addEventListener("click", swallow, { capture: true, once: true });
        addEventListener("pointerup", release, { capture: true, once: true });
        addEventListener("pointercancel", release, { capture: true, once: true });
      }
      // a headline Astro started writing finishes here; one it never reached drafts in on its own once handed over
      if (title?.classList.contains("is-driven")) inks.forEach((_, i) => write(i, 1));
      toHero(); // Astro eases the rest of the way to its spot (the camera rig damps it)
      if (!tl) live.primed = false; // it never rolled: it's simply in its spot, not sliding in from where it waited
      rig.smile = 1;
      gsap.delayedCall(1, () => void (rig.smile = 0));
      handOver();
    }

    /** Astro's at its spot: the words it didn't reach type to their end (and fill), and the page is handed back. */
    function arrive() {
      if (follow) gsap.ticker.remove(follow);
      follow = null;
      const left = done.some((p) => p < 1);
      inks.forEach((_, i) => {
        const p = { v: done[i] };
        gsap.to(p, { v: 1, duration: 0.35, ease: "none", onUpdate: () => write(i, p.v) });
      });
      gsap.delayedCall(left ? 0.4 : 0.05, () => end());
    }

    function roll() {
      if (tl || ended) return;
      clearTimeout(wait);
      title?.classList.add("is-driven");
      const words = inks.map((el) => el.getBoundingClientRect());
      const stop = screenX(-ROLL.half, w, h, tall); // where Astro's trailing edge comes to rest
      // each frame every word is written up to Astro's trailing edge; on a row reaching past where that edge stops (the
      // copy under Astro on a phone) the edge is sped up, so the row is written by the time Astro arrives
      const rows = words.map((r) => {
        const row = words.filter((o) => Math.abs(o.top - r.top) < r.height / 2);
        const left = Math.min(...row.map((o) => o.left)), right = Math.max(...row.map((o) => o.right));
        return { left, gain: (right - left) / Math.max(1, Math.min(right, stop) - left) };
      });
      follow = () => {
        const edge = screenX(live.glide - ROLL.half, w, h, tall);
        words.forEach((r, i) => write(i, (rows[i].left + (edge - rows[i].left) * rows[i].gain - r.left) / r.width));
      };
      gsap.ticker.add(follow);
      tl = gsap.timeline()
        .to(rig, { glide: 0, duration: ROLL.duration, ease: "power2.out" }, 0)
        .to(rig, { turn: 0, duration: 1, ease: "power2.inOut" }, 1.2)
        .set(rig, { smile: 1 }, 2)
        .call(arrive, [], ROLL.duration + 0.15);
    }

    SKIPS.forEach((e) => addEventListener(e, onSkip, { capture: true, passive: false }));
    run.current = { end, roll };
    if (html.dataset.introSkip === "1") end(); // skipped before the page was up

    return () => {
      stop();
      tl?.kill();
      if (!ended) handOverLater = window.setTimeout(handOver, 0);
    };
  }, []);

  // Astro rolls once the scene has drawn; if the device is downgraded to the still meanwhile, it's simply there
  const lastScene = useRef(scene);
  useEffect(() => {
    if (scene === "ready") run.current?.roll();
    if (scene === "none" && lastScene.current !== "none") run.current?.end();
    lastScene.current = scene;
  }, [scene]);
  // no 3D on this device (a still): nothing to roll. Checked after this commit's effects, once Stage has chosen.
  useEffect(() => {
    if (!tierReady) return;
    const t = setTimeout(() => useStage.getState().scene === "none" && run.current?.end());
    return () => clearTimeout(t);
  }, [tierReady]);

  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: EARLY_SKIP }}
    />
  );
}

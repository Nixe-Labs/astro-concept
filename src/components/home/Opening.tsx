"use client";
import "@/styles/in.css";
import { useEffect, useLayoutEffect, useRef } from "react";
import { site } from "@/lib/content";
import { flash } from "@/lib/flash";
import { gsap } from "@/lib/motion";
import { framing, isPortrait, live, rig, setShot, SHOTS, toHero } from "@/lib/rig";
import { lockScroll } from "@/lib/scroll";
import { INTRO_KEY } from "@/lib/session";
import { sound } from "@/lib/sound";
import { useStage, useTierReady } from "@/lib/stage";

const SKIPS = ["pointerdown", "wheel", "touchmove", "keydown"] as const;
// Skip is on screen from first paint, before hydration: note any skip from then on, for the mount to act on
const EARLY_SKIP = `(function(){var d=document.documentElement;if(d.dataset.intro==="1")${JSON.stringify(SKIPS)}.forEach(function(t){addEventListener(t,function(){d.dataset.introSkip="1"},{once:true,passive:true,capture:true})})})()`;
const WAIT = 4000; // ms the 3D scene gets to draw its first frame before the opening cuts straight to the flash

const pad = (n: number) => String(n).padStart(2, "0");
/** HH:MM:SS:FF at 25 fps. */
const timecode = (ms: number) => {
  const f = Math.floor(ms / 40);
  return `00:${pad(Math.floor(f / 1500) % 60)}:${pad(Math.floor(f / 25) % 60)}:${pad(f % 25)}`;
};

// An unmount mid-opening hands over on the next tick; StrictMode's dev remount comes first and cancels it.
let handOverLater = 0;

/**
 * The opening, one continuous shot (spec: astro-3d-redesign): letterbox bars, a running timecode, black. The studio
 * lights clack on bank by bank, Astro's eyes flicker on and blink, it waves hello, the camera pulls back as the screen
 * wakes; it smiles, the flash fires, the bars open on the hero. Any tap, wheel or key skips to the flash.
 * The overlay is server HTML that only html[data-intro="1"] shows (the head script decides before first paint).
 */
export default function Opening() {
  const root = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const run = useRef<{ fire: (e?: Event) => void; start: () => void } | null>(null);
  const scene = useStage((s) => s.scene);
  const tierReady = useTierReady();

  useLayoutEffect(() => {
    clearTimeout(handOverLater);
    const html = document.documentElement;
    const handOver = () => {
      html.dataset.intro = "0"; // in.css hides the overlay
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
    // lights off, close on the head
    setShot(SHOTS.face);
    Object.assign(rig, {
      power: 0, stage: 0, screen: 0, blink: 0, smile: 0, face: "ring", wave: 0, dance: 0, print: 0,
      frameX: 0, frameY: 0, back: isPortrait() ? 1.42 : 1, turn: 0, glide: 0,
    });
    live.primed = false;

    const t0 = performance.now();
    const ticker = setInterval(() => {
      if (clock.current) clock.current.textContent = timecode(performance.now() - t0);
    }, 40);
    const say = (s: string) => () => {
      if (status.current) status.current.textContent = s;
      sound.tick();
    };
    // a bank of studio lights clacks on
    const bank = (v: number) => () => {
      rig.stage = v;
      sound.tick();
    };

    let fired = false;
    let tl: gsap.core.Timeline | null = null;
    const fallback = setTimeout(() => fire(), WAIT);
    const onSkip = (e: Event) => fire(e);
    const stop = () => {
      clearInterval(ticker);
      clearTimeout(fallback);
      SKIPS.forEach((e) => removeEventListener(e, onSkip));
    };

    async function fire(skippedBy?: Event) {
      if (fired) return;
      fired = true;
      stop();
      tl?.kill();
      // the tap that skipped must not land on whatever the overlay was covering
      if (skippedBy) {
        const swallow = (e: Event) => (e.preventDefault(), e.stopPropagation());
        addEventListener("click", swallow, { capture: true, once: true });
        setTimeout(() => removeEventListener("click", swallow, true), 600);
      }
      rig.smile = 1;
      await flash({ streak: true }); // resolves at the peak: change the scene under the white
      toHero();
      rig.smile = 1;
      root.current?.classList.add("is-out");
      handOver();
      gsap.delayedCall(1, () => void (rig.smile = 0));
    }

    function start() {
      if (tl || fired) return;
      clearTimeout(fallback);
      const fr = framing(isPortrait());
      tl = gsap.timeline({ onComplete: () => void fire() })
        .call(say("Lights"), [], 0.3)
        .call(bank(0.34), [], 0.45)
        .call(bank(0.67), [], 0.8)
        .call(bank(1), [], 1.15)
        .call(say("Power on"), [], 1.55)
        .to(rig, { power: 1, duration: 0.6, ease: "none" }, 1.55)
        .to(rig, { blink: 1, duration: 0.07, repeat: 1, yoyo: true, ease: "power1.in" }, 2.25)
        .call(say("Hello"), [], 2.45)
        .set(rig, { face: "happy" }, 2.45)
        .to(rig, { wave: 1, duration: 0.45, ease: "back.out(1.6)" }, 2.45)
        .to(rig, { wave: 0, duration: 0.5, ease: "power2.inOut" }, 3.75)
        .to(rig.cam, { ...SHOTS.hero, duration: 2.1, ease: "power3.inOut" }, 3.1)
        .to(rig, { ...fr, duration: 2.1, ease: "power3.inOut" }, 3.1)
        .to(rig, { screen: 1, duration: 0.5, ease: "power2.out" }, 3.6)
        .set(rig, { face: "ring" }, 4.3)
        .call(say("Smile"), [], 4.75)
        .set(rig, { smile: 1 }, 4.8)
        .to({}, { duration: 0.45 });
    }

    SKIPS.forEach((e) => addEventListener(e, onSkip, { passive: true }));
    run.current = { fire, start };

    return () => {
      stop();
      tl?.kill();
      if (!fired) handOverLater = window.setTimeout(handOver, 0);
    };
  }, []);

  // the shot starts once the scene has drawn; with no 3D on this device (a still instead), a short cut to the flash
  const lastScene = useRef(scene);
  useEffect(() => {
    if (scene === "ready") run.current?.start();
    // the device was downgraded to the still while the shot ran (a change to "none", not the "none" it starts on)
    if (scene === "none" && lastScene.current !== "none" && useStage.getState().intro === "playing") run.current?.fire();
    lastScene.current = scene;
  }, [scene]);
  useEffect(() => {
    if (!tierReady) return;
    const t = setTimeout(() => useStage.getState().scene === "none" && run.current?.fire(), 1400);
    return () => clearTimeout(t);
  }, [tierReady]);

  // a skip noted before hydration fires once the shell (and its flash) is up
  useEffect(() => {
    if (!tierReady || document.documentElement.dataset.introSkip !== "1") return;
    const t = setTimeout(() => run.current?.fire());
    return () => clearTimeout(t);
  }, [tierReady]);

  return (
    <div ref={root} className="in" data-lenis-prevent>
      <div className="in__bar in__bar--top" aria-hidden>
        <span>{site.name}</span>
        <span>Melbourne, AU</span>
      </div>
      <div className="in__bar in__bar--bottom">
        <span className="in__rec t-mono" aria-hidden><i /> REC <span ref={clock}>00:00:00:00</span></span>
        <span ref={status} className="in__status t-mono" aria-hidden>Standby</span>
        {/* any tap, wheel or key skips (window listeners above); this is the visible, focusable way */}
        <button type="button" className="in__skip" aria-label="Skip intro">Skip</button>
      </div>
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: EARLY_SKIP }}
      />
    </div>
  );
}

"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import RackTitle from "@/components/ui/RackTitle";
import { features, notTypical } from "@/lib/content";
import { flash } from "@/lib/flash";
import { asset, printSets } from "@/lib/media";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { framing, isPortrait, poseAt, rig, SNAP_AT } from "@/lib/rig";
import { sound } from "@/lib/sound";
import { useStage } from "@/lib/stage";
import { screenClip } from "./Stage";

/** Screens of scroll between beats (st.css overlaps each beat's full-screen box to match). */
const STEP = 0.6;

const BEATS = [
  { title: "It roams.", copy: `${notTypical.corner} ${notTypical.floor}` },
  { title: "It snaps.", copy: features[0].copy },
  { title: "Made for your event.", copy: features[2].copy },
  { title: "Prints in hand.", copy: features[1].copy },
];

/** Twelve of their real prints, three from each kind of night. */
const RAIN = (["wedding", "corporate", "birthday", "gala"] as const).flatMap((k) => printSets[k].slice(0, 3));
/** Where each lands in the pile: x, y from its centre (% of the pile), and its final turn (deg). The last lands on top. */
const PILE: [number, number, number][] = [
  [-36, 8, -14], [-20, -8, 9], [-4, 11, -4], [12, -6, 16], [28, 10, -10], [40, -2, 7],
  [-30, -1, 21], [18, 4, -19], [2, -10, 3], [-14, 3, 12], [32, -11, -6], [6, 7, -22],
];

/**
 * How it works, told by Astro: the canvas holds still behind four beats while the camera moves round it, its screen
 * changes and its eyes with it. A print slides out of it; then a dozen of their prints rain down into a pile.
 */
export default function Story() {
  const root = useRef<HTMLElement>(null);
  const rain = useRef<HTMLDivElement>(null);
  const [floor, setFloor] = useState(false);
  const done = useStage((s) => s.intro === "done");

  // scroll → rig, once the opening has handed the camera over
  useEffect(() => {
    if (!done) return;
    const stage = root.current?.closest<HTMLElement>(".st");
    const beats = [...(root.current?.querySelectorAll<HTMLElement>(".st-beat") ?? [])];
    const hero = document.getElementById("top");
    if (!stage) return;
    let last = 0, raf = 0, flashedAt = -1e4, printed = 0;
    const apply = () => {
      const s = Math.max(0, -stage.getBoundingClientRect().top / (innerHeight * STEP));
      // one beat speaks at a time: the one the camera is on; the hero's words step aside for the first, and the
      // rain's headline waits until the camera has turned to the floor
      const cur = Math.round(s);
      beats.forEach((b, i) => {
        b.classList.toggle("is-in", i + 1 === cur);
        b.querySelector(".ui-rack")?.classList.toggle("is-in", i + 1 === cur); // its title drafts each time it speaks
      });
      hero?.toggleAttribute("data-past", cur >= 1); // an attribute React doesn't manage (it owns the hero's class)
      setFloor(s >= BEATS.length + 0.6);
      const p = poseAt(s);
      const fr = framing(isPortrait(), s);
      Object.assign(rig.cam, p.shot);
      rig.turn = p.turn;
      rig.glide = p.glide;
      rig.frameX = fr.frameX && p.fx;
      rig.frameY = fr.frameY;
      rig.back = fr.back;
      rig.screen = p.screen;
      rig.face = p.face;
      rig.print = p.print;
      rig.dance = s < 0.35 ? 1 : 0;
      screenClip.current = p.clip;
      // effects belong to arriving at a beat, not to jumping past it (a link, Home/End): the print's whirr only while it
      // slides, the flash only when the scroll lands at the snap
      if (!printed && p.print > 0 && p.print < 1) sound.printer(1400);
      printed = p.print;
      if (last < SNAP_AT && s >= SNAP_AT && s < SNAP_AT + 1 && performance.now() - flashedAt > 1500) {
        flashedAt = performance.now();
        rig.smile = 1;
        void flash({ strength: 0.85 }).then(() => gsap.delayedCall(0.8, () => void (rig.smile = 0)));
      }
      last = s;
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(apply);
    };
    apply();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, [done]);

  // the prints fall from above the screen, tumbling, and land in the pile (scrubbed: scroll back and they fly up)
  useEffect(() => {
    const el = rain.current;
    if (!el || document.documentElement.dataset.tier === "calm") return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 60%", end: "bottom bottom", scrub: 0.7, invalidateOnRefresh: true } });
      gsap.utils.toArray<HTMLElement>(".st-rain__paper", el).forEach((p, i) => {
        const side = i % 2 ? 1 : -1;
        tl.fromTo(p,
          { y: () => -innerHeight * 1.25, x: side * (60 + (i % 5) * 40), rotation: side * (120 + i * 17), rotationX: side * 300, transformPerspective: 900 },
          { y: 0, x: 0, rotation: PILE[i][2], rotationX: 0, duration: 0.75, ease: "power2.in" },
          i * 0.11);
      });
    }, el);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => clearTimeout(t);
  }, []);

  return (
    <section ref={root} id="how" data-sheet="How it works" className="st-story" aria-labelledby="st-story-t">
      <h2 id="st-story-t" className="u-sr">{notTypical.title}</h2>
      {BEATS.map((b, i) => (
        <article key={b.title} className="st-beat">
          <div className="u-wrap st-beat__wrap">
            <div className="st-beat__card">
              <p className="t-label st-beat__n">{String(i + 1).padStart(2, "0")} / 04{i === 0 ? ` · ${notTypical.title}` : ""}</p>
              <RackTitle as="h3" className="t-display st-beat__t" lines={[b.title]} play={false} />
              <p className="t-lead st-beat__copy">{b.copy}</p>
            </div>
          </div>
        </article>
      ))}
      <div ref={rain} className="st-rain">
        <div className="st-rain__pin">
          <div className={`u-wrap st-rain__head${floor ? " is-in" : ""}`}>
            <p className="t-label">{features[1].title}</p>
            <RackTitle className="t-display st-rain__t" lines={["Memories,", "delivered instantly."]} play={floor} />
          </div>
          <div className="st-rain__pile">
            {RAIN.map((c, i) => (
              <figure
                key={c.src} className="st-rain__print"
                style={{ left: `${50 + PILE[i][0]}%`, top: `${50 + PILE[i][1]}%`, "--r": `${PILE[i][2]}deg` } as CSSProperties}
              >
                <div className="st-rain__paper">
                  <img src={asset(c.src)} alt={c.alt} width={c.w} height={c.h} loading="lazy" decoding="async" />
                </div>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

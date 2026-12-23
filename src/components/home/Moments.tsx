"use client";
import "@/styles/mo.css";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import CtaButton from "@/components/ui/CtaButton";
import Lightbox from "@/components/ui/Lightbox";
import RackTitle from "@/components/ui/RackTitle";
import { Play } from "@/components/ui/icons";
import { travel } from "@/lib/deck";
import { asset, photos, printSets, reels, reviewPhotos, type ImageAsset, type VideoAsset } from "@/lib/media";
import { ScrollTrigger } from "@/lib/motion";
import { isPortrait } from "@/lib/rig";
import { useTier, useTierReady } from "@/lib/stage";
import NumLabel from "@/components/ui/NumLabel";

const DeckScene = dynamic(() => import("./DeckScene"), { ssr: false });

type Item = VideoAsset | ImageAsset;
const isVideo = (m: Item): m is VideoAsset => "poster" in m;

/** Their nights by kind (weddings, corporate, birthdays, galas): real prints, reel frames and photos. */
const BY_KIND: Item[][] = [
  [...printSets.wedding, reels.DXgmysiiEqW, reels["DT-k6HJk4fd"], reels["DVc9cujgE-t"], reviewPhotos[0], reviewPhotos[3], reviewPhotos[4]],
  [...printSets.corporate, reels["DURtEG_k_k-"], reels.DVCokIBk5tB, reels.DaEjstaIEmd, reviewPhotos[2],
    photos.scanpan2, photos.scanpan5, photos.scanpan7, photos.scanpan8, photos.scanpan9, photos.scanpan10],
  [...printSets.birthday, reels.DYymkzxIMfi, reviewPhotos[1]],
  [...printSets.gala, reels.DaZMskIoeP6, reels.DT4kEYkAM4r, reels.DTWrMlnkzii, reviewPhotos[5]],
];
/** The deck, dealt round the kinds so any first stretch of it (the ring's front, a phone's 26) is a mix. */
const ITEMS: Item[] = Array.from({ length: Math.max(...BY_KIND.map((k) => k.length)) }, (_, r) => BY_KIND.map((k) => k[r]))
  .flat().filter(Boolean);
/** What each card shows: a reel's poster, a photo's smaller size. */
const face = (m: Item) => asset(isVideo(m) ? m.poster : m.src.replace("-1600.webp", "-800.webp"));
const CARDS = ITEMS.map((m) => ({ src: face(m) }));

/**
 * Moments: on capable devices, one screen where their photos fly in from a loose cloud and settle into a ring that
 * turns as you scroll past (spec: one ring, no hold). Elsewhere, a plain grid of the same photos. Any card opens the
 * full-screen viewer.
 */
export default function Moments() {
  const root = useRef<HTMLElement>(null);
  const tier = useTier();
  const deck = useTierReady() && tier === "full";
  const progress = useRef(0);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [tall, setTall] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const f = () => setTall(isPortrait());
    f();
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);

  // the deck loads a screen before it's reached, and draws only while it's on screen
  useEffect(() => {
    const el = root.current;
    if (!el || !deck) return;
    const ahead = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    const seen = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    ahead.observe(el);
    seen.observe(el);
    return () => (ahead.disconnect(), seen.disconnect());
  }, [deck]);

  // scroll → how far the section has crossed the screen
  useEffect(() => {
    const el = root.current;
    if (!el || !deck) return;
    let raf = 0;
    const apply = () => {
      const r = el.getBoundingClientRect();
      progress.current = travel(r.top, r.height, innerHeight);
    };
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(apply);
    };
    apply();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
    };
  }, [deck]);

  // deck and grid differ in height: re-measure, which also re-holds a link's anchor
  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 60);
    return () => clearTimeout(t);
  }, [deck]);

  return (
    <section ref={root} id="moments" data-sheet="Moments" className="u-section mo pl-seam" data-theme="dark" aria-labelledby="mo-t">
      <div className="mo-frame">
        <div className="mo-deck" aria-hidden>
          {deck && near && (
            <DeckScene items={CARDS} count={tall ? 26 : CARDS.length} progress={progress} active={onScreen} onPick={setOpen} tall={tall} />
          )}
        </div>
        <div className="u-wrap mo-copy">
          <NumLabel n="02">Moments</NumLabel>
          <RackTitle as="h2" id="mo-t" className="t-display mo-title" lines={["Real guests,", <em key="r">real nights.</em>]} />
          <CtaButton variant="ghost" icon="none" onClick={() => setOpen(0)}>Open the gallery</CtaButton>
        </div>
      </div>
      <ul className="u-wrap mo-grid">
        {ITEMS.map((m, i) => (
          <li key={m.src}>
            <button
              type="button" className="mo-grid__item" data-cursor="frame" aria-label={`${isVideo(m) ? "Play" : "View"}: ${m.alt}`}
              onClick={(e) => {
                e.currentTarget.focus(); // Safari doesn't focus buttons on click; the viewer returns focus to it
                setOpen(i);
              }}
            >
              <img src={face(m)} alt="" width={m.w} height={m.h} loading="lazy" decoding="async" />
              {isVideo(m) && <span className="mo-grid__tag"><Play size={9} /> Reel</span>}
            </button>
          </li>
        ))}
      </ul>
      <Lightbox items={ITEMS} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </section>
  );
}

"use client";
import "@/styles/mo.css";
import { useEffect, useRef, useState } from "react";
import LazyVideo from "@/components/ui/LazyVideo";
import Lightbox from "@/components/ui/Lightbox";
import RackTitle from "@/components/ui/RackTitle";
import { Play } from "@/components/ui/icons";
import { asset, photos, reels, reviewPhotos, type ImageAsset, type VideoAsset } from "@/lib/media";
import { srcSetOf } from "@/lib/img";
import { gsap } from "@/lib/motion";
import { useTier } from "@/lib/stage";

type Item = VideoAsset | ImageAsset;
const isVideo = (m: Item): m is VideoAsset => "poster" in m;

/** Their nights, laid out like a magazine spread: reels and photos at different sizes, drifting at different speeds. */
const ITEMS: Item[] = [
  reels.DXgmysiiEqW,
  photos.scanpan2,
  reels.DT4kEYkAM4r,
  reviewPhotos[0],
  photos.scanpan7,
  reels.DaZMskIoeP6,
  photos.scanpan10,
  reels.DTWrMlnkzii,
  reels.DVCokIBk5tB,
];

/** Moments: open any of them full screen (the shared Lightbox, with sound). */
export default function Moments() {
  const root = useRef<HTMLElement>(null);
  const tier = useTier();
  const [open, setOpen] = useState<number | null>(null);

  // each frame drifts at its own speed as the spread scrolls past
  useEffect(() => {
    const el = root.current;
    if (!el || document.documentElement.dataset.tier === "calm") return;
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>("[data-drift]").forEach((f) => {
        gsap.fromTo(f, { yPercent: Number(f.dataset.drift) }, {
          yPercent: -Number(f.dataset.drift), ease: "none",
          scrollTrigger: { trigger: f, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="moments" className="u-section mo" data-theme="light" aria-labelledby="mo-t">
      <div className="u-wrap">
        <header className="ui-head ui-head--split">
          <div>
            <p className="t-label">Moments</p>
            <RackTitle as="h2" id="mo-t" className="t-display ui-head__t" lines={["Real guests,", <em key="r">real nights.</em>]} />
          </div>
          <p className="t-lead ui-head__aside">Weddings, galas, corporate nights and birthdays, as Astro saw them.</p>
        </header>
        <ul className="mo-grid">
          {ITEMS.map((m, i) => {
            const v = isVideo(m);
            return (
              <li key={m.src} className={`mo-item mo-item--${i + 1}`}>
                <figure data-drift={[6, 12, 4, 10, 8, 14, 5, 11, 7][i]}>
                  <figcaption className="t-label">{m.alt}</figcaption>
                  <div className="mo-item__media" style={{ aspectRatio: `${m.w} / ${m.h}` }}>
                    {v && tier === "full" ? (
                      <LazyVideo asset={m} />
                    ) : (
                      <img src={asset(v ? m.poster : m.src)} srcSet={v ? undefined : srcSetOf(m)} sizes="(min-width: 900px) 40vw, 50vw"
                        alt="" width={m.w} height={m.h} loading="lazy" decoding="async" />
                    )}
                    {v && <span className="mo-item__tag"><Play size={9} /> Reel</span>}
                    <button
                      type="button" className="mo-item__open" data-cursor="frame" aria-label={`${v ? "Play" : "View"}: ${m.alt}`}
                      onClick={(e) => {
                        e.currentTarget.focus(); // Safari doesn't focus buttons on click; the Lightbox zooms out of the focused one
                        setOpen(i);
                      }}
                    />
                  </div>
                </figure>
              </li>
            );
          })}
        </ul>
      </div>
      <Lightbox items={ITEMS} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </section>
  );
}

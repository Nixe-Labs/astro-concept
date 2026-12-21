"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import RackTitle from "@/components/ui/RackTitle";
import Lightbox from "@/components/ui/Lightbox";
import { Play } from "@/components/ui/icons";
import { asset, type ImageAsset, type VideoAsset } from "@/lib/media";
import { srcSetOf } from "@/lib/img";

type Item = VideoAsset | ImageAsset;
const isVideo = (m: Item): m is VideoAsset => "poster" in m;
const time = (s: number) => `0:${String(Math.round(s)).padStart(2, "0")}`;
const FAV = 4; // the frame circled in grease pencil (occasion-pages.ts: the fifth)

/**
 * Their footage for the occasion as a photographer's contact sheet (spec §8.4): strips of film on ivory paper, frame
 * numbers in the rebate, one favourite circled in red grease pencil. Any frame opens the shared Lightbox.
 */
export default function Gallery({ items, roll }: { items: Item[]; roll: string }) {
  const sheet = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);

  // the pencil circles the favourite once the sheet is in view
  useEffect(() => {
    const el = sheet.current!;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.dataset.in = "";
      io.disconnect();
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="gallery" className="u-section op-gal" data-cue="wedding" aria-labelledby="op-gal-t">
      <div className="u-wrap">
        <header className="op-head">
          <p className="t-label op-label">CUE · Contact sheet</p>
          <RackTitle id="op-gal-t" className="t-display op-title" lines={[<Fragment key="f">Frame by <em className="t-serif">frame</em></Fragment>]} />
        </header>

        <div ref={sheet} className="op-sheet">
          <p className="op-sheet__note" aria-hidden>
            <span>Astro 400</span>
            <span>{roll}</span>
          </p>
          <ul className="op-sheet__grid">
            {items.map((m, i) => {
              const v = isVideo(m);
              return (
                <li key={m.src} className={`op-cell${i === FAV ? " is-fav" : ""}`}>
                  <button
                    type="button" className="op-cell__pic" data-cursor="frame"
                    aria-label={`${v ? "Play" : "View"}: ${m.alt}`}
                    onClick={(e) => {
                      e.currentTarget.focus(); // Safari doesn't focus buttons on click; the Lightbox zooms out of the focused one
                      setOpen(i);
                    }}
                  >
                    <img
                      src={asset(v ? m.poster : m.src)} srcSet={v ? undefined : srcSetOf(m)}
                      sizes="(min-width: 900px) 180px, 30vw" alt="" width={m.w} height={m.h} loading="lazy" decoding="async"
                    />
                    {v && <span className="op-cell__dur"><Play size={9} />{time(m.duration)}</span>}
                  </button>
                  <span className="op-cell__edge" aria-hidden>
                    <b>{i + 1}</b>
                    <b>▸ {i + 1}A</b>
                  </span>
                  {i === FAV && (
                    <svg className="op-cell__circle" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden>
                      <path
                        pathLength={1}
                        d="M71 9C43 1 11 12 7 50c-4 40 9 82 45 84 35 2 45-29 44-67C95 30 80 9 51 7c-9 0-17 2-23 7"
                      />
                    </svg>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <p className="op-gal__hint t-label" aria-hidden>Open any frame</p>
      </div>
      <Lightbox items={items} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </section>
  );
}

"use client";
import "@/styles/rb.css";
import { useEffect, useRef } from "react";
import { srcSetOf } from "@/lib/img";
import { asset, photos, reels, reviewPhotos, type ImageAsset } from "@/lib/media";
import { gsap } from "@/lib/motion";
import { getLenis } from "@/lib/scroll";

type Shot = { src: string; srcSet?: string; w: number; h: number; alt: string };

const ROWS: Shot[][] = [
  [reviewPhotos[0], photos.scanpan7, reviewPhotos[1], photos.scanpan5, reviewPhotos[2], photos.scanpan2, reviewPhotos[4], photos.scanpan8, reviewPhotos[5], photos.scanpan9]
    .map((p: ImageAsset) => ({ ...p, srcSet: srcSetOf(p) })),
  Object.values(reels).map((r) => ({ src: r.poster, w: r.w, h: r.h, alt: r.alt })),
];

/** Their guests, big: two rows of real party shots sliding opposite ways, faster while the page scrolls. */
export default function Ribbon() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || document.documentElement.dataset.tier === "calm") return;
    const tracks = [...el.querySelectorAll<HTMLElement>(".rb__track")];
    const x = tracks.map((t, i) => (i ? -t.scrollWidth * 0.15 : 0)); // as rb.css starts them
    let on = false;
    const io = new IntersectionObserver(([e]) => (on = e.isIntersecting));
    io.observe(el);
    const tick = (_: number, dt: number) => {
      if (!on) return;
      const push = 1 + Math.min(Math.abs(getLenis()?.velocity ?? 0) * 0.12, 6);
      tracks.forEach((t, i) => {
        const half = t.scrollWidth / 2; // each track holds its shots twice, so half a track is one seamless loop
        x[i] = (x[i] - (i ? -1 : 1) * 0.045 * dt * push) % half;
        if (x[i] > 0) x[i] -= half;
        t.style.transform = `translate3d(${x[i]}px,0,0)`;
      });
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
    };
  }, []);

  return (
    <section ref={root} className="rb u-section" data-theme="light" aria-label="Guests at Astro events">
      <div className="rb__rows">
        {ROWS.map((row, i) => (
          <div key={i} className={`rb__row rb__row--${i}`}>
            <div className="rb__track">
              {[...row, ...row].map((s, j) => (
                <img
                  key={j} src={asset(s.src)} srcSet={s.srcSet} sizes="40vw" alt={j < row.length ? s.alt : ""} aria-hidden={j >= row.length || undefined}
                  width={s.w} height={s.h} loading="lazy" decoding="async"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

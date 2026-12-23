"use client";
import "@/styles/xr.css";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { setXray, useXray } from "@/lib/xrayMode";

const pad = (n: number) => String(n).padStart(2, "0");

/** The section under the middle of the screen as the sheet names it: its [data-sheet], numbered among the page's. */
function sheetAt() {
  const sheets = [...document.querySelectorAll<HTMLElement>("[data-sheet]")];
  const mid = innerHeight / 2;
  const i = sheets.findIndex((s) => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
  return { name: i >= 0 ? sheets[i].dataset.sheet! : document.title.split(" · ")[0].split(" — ")[0], n: i + 1, of: sheets.length };
}

/** Leaves X-ray. Focus on the bar, which is about to go, moves to the switch showing. */
function leave() {
  const lost = document.activeElement?.closest(".xr-bar");
  setXray(false);
  if (lost) [...document.querySelectorAll<HTMLElement>(".xr-dock, .xr-nav")].find((b) => b.getClientRects().length)?.focus();
}

/** The X-ray view's switch: floating above the Book pill on desktop ("dock"), an icon in the header on phones ("nav"),
 * where every floating corner is taken. Only one shows at a time. */
export function XrayToggle({ variant }: { variant: "dock" | "nav" }) {
  const on = useXray();
  return (
    <button type="button" className={`xr-${variant}`} aria-pressed={on} aria-label="X-ray view" onClick={() => setXray(!on)}>
      <svg viewBox="0 0 16 16" aria-hidden>
        <circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M8 0v4M8 12v4M0 8h4M12 8h4" stroke="currentColor" strokeWidth="1.3" />
      </svg>
      {variant === "dock" && <span aria-hidden>X-ray</span>}
    </button>
  );
}

/**
 * nixe's X-ray view: its switch (XrayToggle) turns the page into an engineering drawing of itself: a sheet frame and a
 * bar naming the section under the middle of the screen, headlines as outlines with spec tags, buttons with their
 * measured size, photos as negatives (xr.css), Astro as an X-ray (the 3D scene). Esc or the switch brings it back.
 */
export default function Xray() {
  const on = useXray();
  const pathname = usePathname();
  const [sheet, setSheet] = useState({ name: "", n: 0, of: 0 });

  // on, and again on each page change: the new page's buttons are measured and its sheet named
  useEffect(() => {
    if (!on) return;
    document.querySelectorAll<HTMLElement>(".ui-cta").forEach((b) => {
      const r = b.getBoundingClientRect();
      b.dataset.xrSize = `${Math.round(r.width)} × ${Math.round(r.height)}`;
    });
    let raf = 0;
    const track = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const n = sheetAt();
        setSheet((s) => (n.name === s.name && n.n === s.n && n.of === s.of ? s : n)); // the same sheet: no re-render
      });
    };
    // Esc leaves X-ray, unless it's for the gallery or the menu (heard first, so before they close)
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector('[aria-modal="true"], .sh-menu.is-open') && leave();
    track();
    addEventListener("scroll", track, { passive: true });
    addEventListener("resize", track);
    addEventListener("keydown", esc, true);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", track);
      removeEventListener("resize", track);
      removeEventListener("keydown", esc, true);
    };
  }, [on, pathname]);

  return (
    <>
      <XrayToggle variant="dock" />
      {on && (
        <>
          <div className="xr-sheet" aria-hidden>
            <div className="xr-sheet__frame" />
            {(["top", "bottom"] as const).map((e) => (
              <div key={e} className={`xr-sheet__cols xr-sheet__cols--${e}`}>
                {Array.from({ length: 8 }, (_, i) => <span key={i}>{i + 1}</span>)}
              </div>
            ))}
            {(["left", "right"] as const).map((e) => (
              <div key={e} className={`xr-sheet__rows xr-sheet__rows--${e}`}>
                {"ABCDE".split("").map((c) => <span key={c}>{c}</span>)}
              </div>
            ))}
          </div>
          <div className="xr-bar">
            <span className="xr-bar__on">X-ray</span>
            <span className="xr-bar__name">§ Astro · {sheet.name}</span>
            {sheet.n > 0 && <span className="xr-bar__sheet">Sheet {pad(sheet.n)}/{pad(sheet.of)}</span>}
            <button type="button" className="xr-bar__exit" aria-label="Esc to exit the X-ray view" onClick={leave}>Esc to exit</button>
          </div>
        </>
      )}
    </>
  );
}

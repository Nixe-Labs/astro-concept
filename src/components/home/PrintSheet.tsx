"use client";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import CtaButton from "@/components/ui/CtaButton";
import { asset, printSets } from "@/lib/media";
import { gsap } from "@/lib/motion";
import { sound } from "@/lib/sound";

export type Preset = "wedding" | "corporate" | "birthday" | "gala";
export interface Snap { names: string; date: string; preset: Preset }

/* ---------- Their robot-head mark (the geometry of ui/Logo), two-tone so it sits on any paper ---------- */
type Box = readonly [x: number, y: number, w: number, h: number, r: number];
const EARS: Box[] = [[5, 25, 9.5, 17, 4.75], [49.5, 25, 9.5, 17, 4.75]];
const FACE: Box[] = [[7.6, 29, 2.4, 9, 1.2], [54, 29, 2.4, 9, 1.2], [15.5, 21.5, 33, 26, 11.5]];
const EYES: Box[] = [[22.3, 28, 6.2, 12, 3.1], [35.5, 28, 6.2, 12, 3.1]];
const HEAD = "M32 6c14 0 22 10 22 24v4c0 14-9 24-22 24S10 48 10 34v-4C10 16 18 6 32 6z";
const NOTCH = "M27.6 6.2h8.8l-1.8 9.2h-5.2z";

const boxes = (list: Box[], className: string) =>
  list.map(([x, y, width, height, rx], i) => <rect key={i} className={className} {...{ x, y, width, height, rx }} />);

export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg className={`pr-mark ${className}`} viewBox="0 0 64 64" aria-hidden>
      {boxes(EARS, "pr-mark__head")}
      <path className="pr-mark__head" d={HEAD} />
      {boxes(FACE, "pr-mark__face")}
      <path className="pr-mark__face" d={NOTCH} />
      {boxes(EYES, "pr-mark__eye")}
    </svg>
  );
}

/**
 * Their print format: a 4×6 portrait sheet, four shots of one burst in a 2×2 grid and a branded strip along the
 * bottom (like their "SCANPAN 70" print). Everything marked data-paint is also drawn into the canvas for the passes,
 * so CSS stays the single source of truth for every preset.
 */
export function SheetFace({ names, date, preset, mini = false }: Snap & { mini?: boolean }) {
  return (
    <div className="pr-face" data-preset={preset} data-paint="box">
      <div className="pr-face__cells">
        {printSets[preset].map((c) => (
          <img key={c.src} className="pr-face__cell" data-paint="img" src={asset(c.src)} alt={mini ? "" : c.alt}
            width={c.w} height={c.h} loading="lazy" decoding="async" />
        ))}
      </div>
      <div className="pr-strip" data-paint="box">
        {preset === "corporate" && (
          <span className="pr-strip__logo" data-paint="box"><span className="pr-strip__logo-t" data-paint="text">Your logo</span></span>
        )}
        <span className="pr-strip__text">
          <span className="pr-strip__names" data-paint="text" style={{ "--n": Math.max(names.length, 1) } as CSSProperties}>{names}</span>
          <span className="pr-strip__meta">
            <i className="pr-strip__rule" data-paint="box" />
            <span className="pr-strip__mark" data-paint="mark"><Mark /></span>
            <span className="pr-strip__date" data-paint="text">{date}</span>
            <i className="pr-strip__rule" data-paint="box" />
          </span>
        </span>
      </div>
    </div>
  );
}

/* ---------- Composing the sheet into a canvas ---------- */
type Rect = { x: number; y: number; w: number; h: number };

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Where el sits inside root, from layout offsets, so the sheet's own transforms don't matter. */
function rel(el: HTMLElement, root: HTMLElement): Rect {
  let x = 0, y = 0;
  for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

function paintBox(ctx: CanvasRenderingContext2D, r: Rect, cs: CSSStyleDeclaration) {
  const rad = parseFloat(cs.borderTopLeftRadius) || 0;
  if (cs.backgroundColor !== "transparent" && !/^rgba\(.*,\s*0\)$/.test(cs.backgroundColor)) {
    ctx.fillStyle = cs.backgroundColor;
    rr(ctx, r.x, r.y, r.w, r.h, rad);
    ctx.fill();
  }
  const bw = parseFloat(cs.borderTopWidth) || 0;
  if (bw && cs.borderTopStyle !== "none") {
    ctx.strokeStyle = cs.borderTopColor;
    ctx.lineWidth = bw;
    rr(ctx, r.x + bw / 2, r.y + bw / 2, r.w - bw, r.h - bw, rad - bw / 2);
    ctx.stroke();
  }
}

function paintImg(ctx: CanvasRenderingContext2D, r: Rect, im: HTMLImageElement) {
  const s = Math.max(r.w / im.naturalWidth, r.h / im.naturalHeight), sw = r.w / s, sh = r.h / s;
  ctx.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, r.x, r.y, r.w, r.h);
}

/** One line of text where CSS put it: same font, colour, tracking, alignment and baseline (half-leading). */
function paintText(ctx: CanvasRenderingContext2D, el: HTMLElement, r: Rect, cs: CSSStyleDeclaration, scale: number) {
  let t = (el.textContent ?? "").trim();
  if (!t) return;
  if (cs.textTransform === "uppercase") t = t.toUpperCase();
  const size = parseFloat(cs.fontSize);
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
  ctx.fillStyle = cs.color;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const ls = parseFloat(cs.letterSpacing) || 0;
  const m = ctx.measureText(t);
  const asc = m.fontBoundingBoxAscent || size * 0.8, desc = m.fontBoundingBoxDescent || size * 0.2;
  const lh = parseFloat(cs.lineHeight) || size * 1.2;
  const tw = m.width + ls * [...t].length; // CSS tracks after every glyph, the last one included
  let x = cs.textAlign === "center" ? r.x + (r.w - tw) / 2 : cs.textAlign === "right" || cs.textAlign === "end" ? r.x + r.w - tw : r.x;
  const y = r.y + (lh - asc - desc) / 2 + asc;
  const glow = /(rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px/.exec(cs.textShadow);
  if (glow) {
    // canvas shadows ignore the transform, so they take the device scale by hand
    ctx.shadowColor = glow[1];
    ctx.shadowOffsetX = +glow[2] * scale;
    ctx.shadowOffsetY = +glow[3] * scale;
    ctx.shadowBlur = +glow[4] * scale;
  }
  const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if (!ls) ctx.fillText(t, x, y);
  else if ("letterSpacing" in (ctx as object)) {
    c.letterSpacing = `${ls}px`;
    ctx.fillText(t, x, y);
    c.letterSpacing = "0px";
  } else
    for (const ch of t) {
      ctx.fillText(ch, x, y);
      x += ctx.measureText(ch).width + ls;
    }
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
}

function paintMark(ctx: CanvasRenderingContext2D, r: Rect, cs: CSSStyleDeclaration) {
  const fill = (colour: string, list: Box[], path?: string) => {
    ctx.fillStyle = colour;
    for (const [x, y, w, h, rad] of list) {
      rr(ctx, x, y, w, h, rad);
      ctx.fill();
    }
    if (path) ctx.fill(new Path2D(path));
  };
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.scale(r.w / 64, r.h / 64);
  fill(cs.getPropertyValue("--pr-mk").trim(), EARS, HEAD);
  fill(cs.getPropertyValue("--pr-mk-face").trim(), FACE, NOTCH);
  fill(cs.getPropertyValue("--pr-mk-eye").trim(), EYES);
  ctx.restore();
}

/** The sheet as it will come out, drawn once from the live DOM at `dpr`. */
async function compose(face: HTMLElement, dpr: number) {
  const w = face.offsetWidth, h = face.offsetHeight;
  const cv = document.createElement("canvas");
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx || !w || !h) throw new Error("no canvas");
  const els = [face, ...face.querySelectorAll<HTMLElement>("[data-paint]")].filter((el) => el.offsetWidth > 0);
  const pics = new Map<Element, HTMLImageElement>();
  await Promise.all(
    els.map(async (el) => {
      if (el instanceof HTMLImageElement) {
        const im = new Image();
        im.src = el.currentSrc || el.src;
        await im.decode();
        pics.set(el, im);
      } else if (el.dataset.paint === "text") {
        const cs = getComputedStyle(el);
        await document.fonts.load(`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, el.textContent ?? "");
      }
    }),
  );
  ctx.scale(cv.width / w, cv.height / h);
  for (const el of els) {
    const r = rel(el, face), cs = getComputedStyle(el), kind = el.dataset.paint;
    if (kind === "box") paintBox(ctx, r, cs);
    else if (kind === "img") paintImg(ctx, r, pics.get(el)!);
    else if (kind === "text") paintText(ctx, el, r, cs, cv.width / w);
    else if (kind === "mark") paintMark(ctx, r, cs);
  }
  return cv;
}

/** Dye-sub is subtractive: yellow alone is (255, 255, b), yellow + magenta is (255, g, b), then cyan completes it. */
function separate(src: HTMLCanvasElement, out: HTMLCanvasElement[]) {
  const { width: w, height: h } = src;
  const full = src.getContext("2d")!.getImageData(0, 0, w, h);
  const y = new ImageData(new Uint8ClampedArray(full.data), w, h);
  const ym = new ImageData(new Uint8ClampedArray(full.data), w, h);
  for (let i = 0; i < full.data.length; i += 4) {
    y.data[i] = y.data[i + 1] = 255;
    ym.data[i] = 255;
  }
  [y, ym, full].forEach((d, k) => {
    out[k].width = w;
    out[k].height = h;
    out[k].getContext("2d")!.putImageData(d, 0, 0);
  });
}

/* ---------- The run: feed, three dye passes, overcoat, drop ---------- */
const PASSES = [{ id: "y", c: "#ffe14d" }, { id: "m", c: "#ff2fb9" }, { id: "c", c: "#00c8ff" }] as const;
const PASS = 0.82; // seconds per pass, the overcoat included (the printer sound splits 4 × this)
const STEPS = 8; // stepper jerks while the blank sheet feeds out
const DROP = 5; // yPercent the sheet falls once it is cut free…
const TILT = -2.2; // …and the angle it settles at (pr.css .pr-again undoes it)

function feedAndPrint(el: HTMLElement, face: HTMLElement, layers: HTMLCanvasElement[], ok: boolean, printer: HTMLElement, clear: boolean) {
  const head = el.querySelector<HTMLElement>(".pr-sheet__head")!;
  const gloss = el.querySelector<HTMLElement>(".pr-sheet__gloss")!;
  const H = el.offsetHeight;
  const ink = ok ? layers : [face]; // without a canvas the passes become one plain wipe of the finished face
  const tl = gsap.timeline();
  if (clear) tl.to(el, { yPercent: "+=16", autoAlpha: 0, duration: 0.38, ease: "power2.in" });
  tl.set(el, { yPercent: -101, y: 0, rotation: 0, autoAlpha: 1 })
    .set([face, ...layers], { autoAlpha: 0 })
    .set(ink, { autoAlpha: 1, clipPath: "inset(0% 0% 100% 0%)" })
    .call(() => void (printer.dataset.pass = "feed"));
  for (let i = 1; i <= STEPS; i++)
    tl.to(el, { yPercent: -101 + (101 * i) / STEPS, duration: 0.07, ease: "power2.out" }).to({}, { duration: 0.045 });
  tl.call(() => sound.printer(PASS * 4000));
  ink.forEach((layer, k) => {
    const pass = PASSES[ok ? k : 2], p = { v: 0 };
    tl.call(() => {
      printer.dataset.pass = pass.id;
      head.style.setProperty("--pr-pass", pass.c);
    })
      .set(head, { autoAlpha: 1, y: 0 })
      .to(p, {
        v: 1, duration: PASS - 0.1, ease: "none",
        onUpdate: () => {
          layer.style.clipPath = `inset(0% 0% ${(1 - p.v) * 100}% 0%)`;
          head.style.transform = `translate3d(0, ${p.v * H}px, 0)`;
        },
      })
      .set(head, { autoAlpha: 0 })
      .to({}, { duration: 0.1 });
  });
  tl.call(() => void (printer.dataset.pass = "o"))
    .fromTo(gloss, { xPercent: -100, autoAlpha: 1 }, { xPercent: 250, duration: PASS, ease: "power2.inOut", immediateRender: false })
    // the finished face takes over under the sheen
    .set(face, { autoAlpha: 1, clipPath: "none" }, `-=${PASS * 0.55}`)
    .set(layers, { autoAlpha: 0 }, "<")
    .set(gloss, { autoAlpha: 0 })
    .call(() => void delete printer.dataset.pass)
    // cut free: it drops out of the slot and settles with a slight tilt
    .to(el, { yPercent: DROP + 2, rotation: TILT * 1.5, duration: 0.34, ease: "power2.in" })
    .to(el, { yPercent: DROP, rotation: TILT, duration: 0.7, ease: "back.out(2.4)" });
  return tl;
}

interface Props extends Snap {
  /** bump to print what the face shows now (calm: the finished print fades back in) */
  run: number;
  stale: boolean;
  sheetRef: RefObject<HTMLDivElement | null>;
  /** the job really starts: the printer is on screen */
  onStart: () => void;
  onPrinted: (s: Snap) => void;
  onAgain: () => void;
}

/** The dark printer and the sheet that feeds out of its slot. data-state: blank → printing → printed. */
export default function PrintSheet({ names, date, preset, run, stale, sheetRef, onStart, onPrinted, onAgain }: Props) {
  const feed = useRef<HTMLDivElement>(null);
  const printer = useRef<HTMLDivElement>(null);
  const live = useRef<Snap>({ names, date, preset });
  const begin = useRef(onStart);
  const done = useRef(onPrinted);
  const onTable = useRef(false);
  const [state, setState] = useState<"blank" | "printing" | "printed">("blank");

  useEffect(() => {
    live.current = { names, date, preset };
    begin.current = onStart;
    done.current = onPrinted;
  });

  // calm: the finished print from the start, no feed and no passes
  useEffect(() => {
    const el = sheetRef.current;
    if (document.documentElement.dataset.tier !== "calm" || !el) return;
    const ctx = gsap.context(() => gsap.set(el, { yPercent: DROP, y: 0, rotation: TILT }));
    onTable.current = true;
    setState("printed");
    return () => ctx.revert();
  }, [sheetRef]);

  useEffect(() => {
    const el = sheetRef.current, box = feed.current, pr = printer.current;
    if (!run || !el || !box || !pr) return;
    const ctx = gsap.context(() => {});
    if (document.documentElement.dataset.tier === "calm") {
      // calm: Touch to start brings the finished print back with a soft fade
      ctx.add(() => gsap.fromTo(el, { autoAlpha: 0.35 }, { autoAlpha: 1, duration: 0.6, ease: "power1.out" }));
      return () => ctx.revert();
    }
    let dead = false;

    const go = async () => {
      begin.current();
      setState("printing");
      const snap = live.current, tier = document.documentElement.dataset.tier;
      const face = el.querySelector<HTMLElement>(".pr-face")!;
      const layers = [...el.querySelectorAll<HTMLCanvasElement>(".pr-sheet__layer")];
      const finish = () => {
        onTable.current = true;
        layers.forEach((c) => (c.width = c.height = 0)); // hand the pixels back
        setState("printed");
        done.current(snap);
      };
      let ok = false;
      try {
        separate(await compose(face, Math.min(devicePixelRatio || 1, tier === "full" ? 2 : 1.25)), layers);
        ok = true;
      } catch {
        // no 2D canvas or an image failed to decode: fall back to a plain wipe
      }
      if (dead) return;
      ctx.add(() => feedAndPrint(el, face, layers, ok, pr, onTable.current).eventCallback("onComplete", finish));
    };

    // the job waits until the printer is on screen, so a passing scroller sees the print happen
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio < 0.3) return; // the first callback also reports a sliver
      io.disconnect();
      void go();
    }, { threshold: 0.3 });
    io.observe(box);
    return () => {
      dead = true;
      io.disconnect();
      ctx.kill(); // kill, not revert: the next run carries the sheet away from where this one left it
    };
  }, [run, sheetRef]);

  return (
    <div className="pr-print">
      <div ref={printer} className="pr-printer" aria-hidden>
        <Mark className="pr-printer__mark" />
        <span className="pr-printer__leds">
          {["y", "m", "c", "o"].map((p) => <i key={p} data-p={p}>{p}</i>)}
        </span>
        <i className="pr-printer__slot" />
      </div>
      <div ref={feed} className="pr-feed">
        <div ref={sheetRef} className="pr-sheet" data-state={state} data-preset={preset} data-stale={stale || undefined} data-cursor="frame">
          <SheetFace names={names} date={date} preset={preset} />
          {[0, 1, 2].map((k) => <canvas key={k} className="pr-sheet__layer" aria-hidden />)}
          <i className="pr-sheet__head" aria-hidden />
          <i className="pr-sheet__gloss" aria-hidden />
          {stale && state === "printed" && (
            // the wrapper places it: CtaButton's magnetic hover owns the button's own transform
            <div className="pr-again">
              <CtaButton size="sm" icon="none" onClick={onAgain}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                  <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" />
                </svg>
                Print again
              </CtaButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

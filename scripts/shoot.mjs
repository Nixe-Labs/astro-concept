#!/usr/bin/env node
// Visual QA: screenshots and frame sequences of a page in WebKit/Chromium at phone and desktop sizes.
//
//   node scripts/shoot.mjs --path /lab/hero/ --device iphone --scroll 0,0.5,1 --frames 4 --interval 250
//   node scripts/shoot.mjs --path / --device desktop --wheel 12 --query tier=light --reduced --full
//
// Options
//   --base URL          default http://localhost:3100 (the shared dev server)
//   --path /x/          page path (keep the trailing slash)
//   --query a=1&b=2     appended to the URL
//   --device            iphone (393x852 @2, webkit) | android (412x915 @2, chromium) | desktop (1440x900 @1, chromium)
//   --engine            webkit | chromium (overrides the device default)
//   --dpr N             device scale factor override
//   --wait ms           after load (default 1500)
//   --settle ms         after each scroll step (default 900)
//   --scroll a,b,c      scroll positions as fractions of the scrollable height (default 0)
//   --to #id[,#id]      scroll to elements instead (top of element at top of viewport)
//   --wheel N           instead of jumps, scroll the whole page with N wheel/touch steps and shoot after each
//   --frames N          frames per position (default 1), --interval ms between frames (default 200)
//   --click sel         click (tap on phones) before shooting; repeatable
//   --type "sel=text"   type into a field before shooting; repeatable
//   --reduced           prefers-reduced-motion: reduce
//   --full              also a full-page screenshot at the end
//   --out dir           default shots/<device>-<engine>
//   --quality N         JPEG quality (default 72)
// Prints the files it wrote, then any console errors / page errors / failed requests.
import { chromium, webkit } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? def : args[i + 1];
};
const flag = (name) => args.includes(`--${name}`);
const all = (name) => args.flatMap((a, i) => (a === `--${name}` ? [args[i + 1]] : []));

const DEVICES = {
  iphone: { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, engine: "webkit",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1" },
  android: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, engine: "chromium",
    userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, engine: "chromium" },
};

const deviceName = opt("device", "iphone");
const dev = DEVICES[deviceName];
if (!dev) throw new Error(`unknown --device ${deviceName}`);
const engineName = opt("engine", dev.engine);
const engine = engineName === "webkit" ? webkit : chromium;
const base = opt("base", "http://localhost:3100");
const query = opt("query", "");
const url = `${base}${opt("path", "/")}${query ? (query.startsWith("?") ? query : `?${query}`) : ""}`;
const out = opt("out", path.join("shots", `${deviceName}-${engineName}`));
const quality = Number(opt("quality", "72"));
const frames = Number(opt("frames", "1"));
const interval = Number(opt("interval", "200"));
const settle = Number(opt("settle", "900"));
fs.mkdirSync(out, { recursive: true });

const written = [];
const problems = [];
let n = 0;

const browser = await engine.launch();
const { engine: _e, ...ctxOpts } = dev;
const ctx = await browser.newContext({
  ...ctxOpts,
  deviceScaleFactor: opt("dpr") ? Number(opt("dpr")) : dev.deviceScaleFactor,
  reducedMotion: flag("reduced") ? "reduce" : "no-preference",
});
const page = await ctx.newPage();
page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
page.on("requestfailed", (r) => problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText ?? ""}`));
page.on("response", (r) => r.status() >= 400 && problems.push(`http ${r.status()}: ${r.url()}`));

async function shoot(label) {
  for (let f = 0; f < frames; f++) {
    const file = path.join(out, `${String(n++).padStart(3, "0")}-${label}${frames > 1 ? `-f${f}` : ""}.jpg`);
    await page.screenshot({ path: file, type: "jpeg", quality });
    written.push(file);
    if (f < frames - 1) await page.waitForTimeout(interval);
  }
}

await page.goto(url, { waitUntil: "load", timeout: 60_000 });
await page.waitForTimeout(Number(opt("wait", "1500")));

for (const t of all("type")) {
  const [sel, ...rest] = t.split("=");
  await page.locator(sel).first().fill(rest.join("="));
}
for (const sel of all("click")) {
  const el = page.locator(sel).first();
  if (dev.hasTouch) await el.tap();
  else await el.click();
  await page.waitForTimeout(300);
}

const scrollMax = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);

if (opt("wheel")) {
  const steps = Number(opt("wheel"));
  const max = await scrollMax();
  await shoot("w00");
  for (let i = 1; i <= steps; i++) {
    const target = Math.round((max * i) / steps);
    // Wheel on desktop (goes through Lenis); direct scroll on touch devices (native scrolling there).
    if (dev.hasTouch) await page.evaluate((y) => window.scrollTo(0, y), target);
    else {
      const cur = await page.evaluate(() => scrollY);
      const dy = target - cur;
      for (let k = 0; k < 6; k++) { await page.mouse.wheel(0, dy / 6); await page.waitForTimeout(40); }
    }
    await page.waitForTimeout(settle);
    await shoot(`w${String(i).padStart(2, "0")}`);
  }
} else if (opt("to")) {
  for (const sel of opt("to").split(",")) {
    await page.evaluate((s) => { const el = document.querySelector(s); if (el) window.scrollTo(0, el.getBoundingClientRect().top + scrollY); }, sel);
    await page.waitForTimeout(settle);
    await shoot(sel.replace(/[^a-z0-9]+/gi, ""));
  }
} else {
  const max = await scrollMax();
  for (const s of opt("scroll", "0").split(",").map(Number)) {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(max * s));
    await page.waitForTimeout(s === 0 ? 0 : settle);
    await shoot(`s${Math.round(s * 100)}`);
  }
}

if (flag("full")) {
  const file = path.join(out, `${String(n++).padStart(3, "0")}-full.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality, fullPage: true });
  written.push(file);
}

const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
await browser.close();

console.log(`url: ${url}  device: ${deviceName}  engine: ${engineName}`);
for (const f of written) console.log(f);
if (overflow > 0) problems.push(`horizontal overflow: ${overflow}px`);
console.log(problems.length ? `PROBLEMS (${problems.length}):\n${[...new Set(problems)].join("\n")}` : "no console errors, page errors or failed requests");

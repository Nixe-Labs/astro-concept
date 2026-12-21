import { test, expect, type Page } from "@playwright/test";

// Overheard (spec §7.4) on its lab route. Lab routes only exist under `next dev` (E2E_BASE set).
const LAB = "/lab/overheard/";
const QUOTES = [
  "freaking awesome, like what the hell",
  "so much better than a normal photo booth",
  "People are still talking about it.",
];
// The burned-in caption area of ohAwesome / ohBetter, as fractions of the frame height (media report, task 2).
const CAPTIONS: [number, number][] = [[0.61, 0.75], [0.51, 0.73]];

/** A frame-local flash as it started: its beat, when, where its frame was (fractions of the screen), how white. */
type Flash = { beat: string; t: number; top: number; opacity: number };
declare global {
  interface Window {
    __ohFlashes: Flash[];
  }
}

async function open(page: Page, query = "") {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  // Record every frame flash at its start, so a peak is never missed by frame sampling: the flash is a compositor
  // animation whose first painted frame is its first keyframe, and the computed opacity at its start is that keyframe.
  await page.addInitScript(() => {
    const log: Flash[] = (window.__ohFlashes = []);
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (this: Element, ...args: Parameters<Element["animate"]>) {
      const a = animate.apply(this, args);
      if (this.classList.contains("oh-flash")) {
        const r = this.getBoundingClientRect();
        log.push({
          beat: (this.closest(".oh-beat") as HTMLElement).dataset.beat!, t: performance.now(),
          top: r.top / innerHeight, opacity: Number(getComputedStyle(this).opacity),
        });
      }
      return a;
    };
  });
  const res = await page.goto(LAB + query);
  test.skip(!process.env.E2E_BASE && res?.status() === 404, "lab routes exist only under next dev");
  expect(res?.status()).toBe(200);
  await expect(page.locator("#overheard")).toBeAttached();
  return errors;
}

const flashes = (page: Page) => page.evaluate(() => window.__ohFlashes);
const flashOf = (beat: number) => `#overheard .oh-beat[data-beat="${beat}"] .oh-flash`;
const jump = (page: Page, y: number) => page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y); // the site sets scroll-behavior: smooth
// GSAP leaves an inline opacity on the page flash once it has run; it stays untouched if it never did
const pageFlashRan = (page: Page) => page.locator(".sh-flash").evaluate((el) => (el as HTMLElement).style.opacity !== "");

test("the four beats: three quotes in order, the wordless beat, Effie's card", async ({ page }) => {
  const errors = await open(page);
  const s = page.locator("#overheard");
  await expect(s).toHaveAttribute("data-cue", "party");
  await expect(s.getByRole("heading", { level: 2 })).toContainText(/overheard/i);

  const beats = s.locator(".oh-beat");
  await expect(beats).toHaveCount(4);
  const quotes = s.locator(".oh-quote");
  await expect(quotes).toHaveCount(3);
  for (const [i, q] of QUOTES.entries()) await expect(quotes.nth(i)).toContainText(q);

  // beat 3 is wordless: its only words are the label
  await expect(beats.nth(2)).toContainText("Speechless");
  await expect(beats.nth(2).locator(".oh-quote")).toHaveCount(0);

  // beat 4: Effie's review as a title card with five Google stars
  const card = beats.nth(3);
  await expect(card).toHaveClass(/oh-card/);
  await expect(card).toContainText("Effie K.");
  const stars = card.getByRole("img", { name: /5 stars/i });
  await expect(stars).toHaveCount(1);
  await expect(stars.locator(".oh-star")).toHaveCount(5);

  // three clips in lit frames, and the card has none
  await expect(s.locator(".oh-beat .ui-frame")).toHaveCount(3);
  await expect(card.locator(".ui-frame")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("frosted bands cover each burned-in caption and carry no words: the quote appears once", async ({ page }) => {
  // calm stacks every beat, so every frame can be measured
  const errors = await open(page, "?tier=calm");
  const bands = page.locator("#overheard .oh-band");
  await expect(bands).toHaveCount(2);
  for (const [i, [top, bottom]] of CAPTIONS.entries()) {
    const band = bands.nth(i);
    expect(await band.textContent()).toBe("");
    await band.scrollIntoViewIfNeeded();
    const g = await band.evaluate((el) => {
      const screen = el.closest(".ui-frame__screen")!;
      const b = el.getBoundingClientRect(), s = screen.getBoundingClientRect();
      const v = getComputedStyle(screen.querySelector("video")!) as CSSStyleDeclaration & { webkitMaskImage?: string };
      return {
        top: (b.top - s.top) / s.height,
        bottom: (b.bottom - s.top) / s.height,
        left: b.left - s.left,
        right: s.right - b.right,
        glass: getComputedStyle(el.querySelector(".oh-band__glass")!).filter,
        mask: `${v.maskImage ?? ""} ${v.webkitMaskImage ?? ""}`,
      };
    });
    expect(g.top).toBeLessThanOrEqual(top + 0.002);
    expect(g.bottom).toBeGreaterThanOrEqual(bottom - 0.002);
    expect(g.left).toBeLessThanOrEqual(0.5);
    expect(g.right).toBeLessThanOrEqual(0.5);
    // frosted, and the burned-in words can't show through in any engine: the video itself is cut out of the strip
    expect(g.glass).toContain("blur");
    expect(g.mask).toContain("gradient");
  }
  expect(errors).toEqual([]);
});

test("desktop: pinned for four screens, a beat per quarter, frame-local flash cuts", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-chromium", "desktop pin");
  const errors = await open(page, "?tier=full");
  const s = page.locator("#overheard");
  await expect(s).toHaveClass(/is-pinned/);
  const beats = s.locator(".oh-beat");
  const vh = page.viewportSize()!.height;
  const top = await s.evaluate((el) => el.getBoundingClientRect().top + scrollY);

  for (const i of [0, 1, 2, 3]) {
    if (i > 0) await page.waitForTimeout(600); // flashes are rate-limited to two a second
    await jump(page, Math.round(top + (i + 0.5) * vh));
    await expect(beats.nth(i)).toHaveAttribute("data-state", "in");
    for (const j of [0, 1, 2, 3].filter((j) => j !== i)) await expect(beats.nth(j)).not.toHaveAttribute("data-state", "in");
    // each clip develops from full white in its own frame; into the card, the last frame whites out instead
    if (i < 3)
      await expect.poll(async () => (await flashes(page)).filter((f) => f.beat === String(i + 1)).map((f) => f.opacity)).toEqual([1]);
    else await expect.poll(() => page.locator(flashOf(3)).evaluate((el) => (el as HTMLElement).style.opacity)).toBe("1");
    // the card shares the stage: nothing of it (the Google mark included) shows before its quarter
    if (i < 3) await expect(s.locator(".oh-stars")).toHaveCSS("opacity", "0");
    // the stage holds still at the top of the screen
    await expect.poll(() => s.locator(".oh-stage").evaluate((el) => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  }

  // past the pin, the section scrolls away with the card showing
  await jump(page, Math.round(top + 4.6 * vh));
  await expect(beats.nth(3)).toHaveAttribute("data-state", "in");
  await expect.poll(() => s.locator(".oh-stage").evaluate((el) => el.getBoundingClientRect().top)).toBeLessThan(-0.4 * vh);
  expect(await pageFlashRan(page)).toBe(false); // never the page flash
  expect(errors).toEqual([]);
});

test("desktop: a fast scrub still cuts, but never flashes more than twice a second", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-chromium", "desktop pin");
  const errors = await open(page, "?tier=full");
  const s = page.locator("#overheard");
  await expect(s).toHaveClass(/is-pinned/);
  const vh = page.viewportSize()!.height;
  const top = await s.evaluate((el) => el.getBoundingClientRect().top + scrollY);
  const y = (q: number) => Math.round(top + q * vh);
  await jump(page, y(0.5));
  await expect(s.locator('.oh-beat[data-beat="1"]')).toHaveAttribute("data-state", "in");
  await page.waitForTimeout(700); // past beat 1's arrival flash

  // 1 → 2 → 3 → 1, each scroll as soon as the last cut has landed
  const { start, landed, left } = await page.evaluate(
    async (steps) => {
      const start = performance.now();
      for (const [y, beat] of steps) {
        scrollTo({ top: y, behavior: "instant" });
        const b = document.querySelector<HTMLElement>(`#overheard .oh-beat[data-beat="${beat}"]`)!;
        for (let k = 0; k < 120 && b.dataset.state !== "in"; k++) await new Promise((r) => requestAnimationFrame(r));
      }
      const landed = performance.now();
      await new Promise((r) => setTimeout(r, 1400)); // longer than any flash
      return { start, landed, left: Number(getComputedStyle(document.querySelector(".oh-beat[data-beat='1'] .oh-flash")!).opacity) };
    },
    [[y(1.5), 2], [y(2.5), 3], [y(0.5), 1]] as [number, number][],
  );
  await expect(s.locator('.oh-beat[data-beat="1"]')).toHaveAttribute("data-state", "in");
  const cuts = (await flashes(page)).filter((f) => f.t >= start);
  expect(cuts[0]).toMatchObject({ beat: "2", opacity: 1 }); // the first cut flashes
  // Every cut was decided between `start` and `landed`. Inside half a second of the first flash the next two just cut
  // (two flashes a second at most; WCAG 2.3.1 allows three). A loaded runner can stretch the scrub past that.
  if (landed - start < 500) expect(cuts).toHaveLength(1);
  expect(left).toBeLessThan(0.01); // and the frame it lands on is not left white
  expect(errors).toEqual([]);
});

test("phone: no pin; each frame flashes once half on screen, and its title racks in on screen", async ({ page }, info) => {
  test.skip(info.project.name !== "iphone-webkit", "phone layout");
  const errors = await open(page, "?tier=full");
  const s = page.locator("#overheard");
  await expect(s).not.toHaveClass(/is-pinned/);
  const second = s.locator(".oh-beat").nth(1);
  await expect(second).not.toHaveAttribute("data-state", "in");
  await expect.poll(async () => (await flashes(page)).map((f) => f.beat)).toEqual(["1"]); // beat 1 flashed on load
  await page.waitForTimeout(600); // flashes are rate-limited to two a second

  // a slow finger scroll: where is the title when it starts to rack in, and where is the bottom letterbox bar?
  const { racked, floor } = await second.evaluate(async (b) => {
    const quote = b.querySelector(".oh-quote")!, vh = innerHeight;
    let racked = NaN;
    new MutationObserver(() => {
      if (b.dataset.state === "in" && Number.isNaN(racked)) racked = quote.getBoundingClientRect().top / vh;
    }).observe(b, { attributeFilter: ["data-state"] });
    scrollTo({ top: b.querySelector(".ui-frame")!.getBoundingClientRect().top + scrollY - vh, behavior: "instant" }); // frame just below the fold
    while (Number.isNaN(racked) && quote.getBoundingClientRect().top > 0.3 * vh) {
      scrollBy({ top: 8, behavior: "instant" });
      await new Promise((r) => requestAnimationFrame(r));
    }
    return { racked, floor: document.querySelector(".oh-bar--bot")!.getBoundingClientRect().top / vh };
  });
  // the words rise while the title is on screen, above the bar, not below the fold
  expect(racked).toBeLessThan(floor);
  expect(racked).toBeGreaterThan(0.6);
  // the frame flashed from full white once, with at least half of it on screen
  const mine = (await flashes(page)).filter((f) => f.beat === "2");
  expect(mine).toHaveLength(1);
  expect(mine[0].opacity).toBe(1);
  expect(mine[0].top).toBeLessThan(0.62);

  await second.locator(".oh-quote").scrollIntoViewIfNeeded();
  for (const w of [second.locator(".oh-w").first(), second.locator(".oh-w").last()]) await expect(w).toHaveCSS("opacity", "1");
  expect(await pageFlashRan(page)).toBe(false);
  expect(errors).toEqual([]);
});

test("calm: no pin, no flash, no autoplay; every quote is already set", async ({ page }) => {
  const errors = await open(page, "?tier=calm");
  const s = page.locator("#overheard");
  await expect(s).not.toHaveClass(/is-pinned/);
  const words = s.locator(".oh-w");
  expect(await words.count()).toBeGreaterThan(10);
  expect(await words.evaluateAll((ws) => ws.filter((w) => getComputedStyle(w).opacity !== "1").length)).toBe(0);
  // scroll through the whole scene: nothing flashes
  const bottom = await s.evaluate((el) => el.getBoundingClientRect().bottom + scrollY);
  for (const f of [0.25, 0.5, 0.75, 1]) {
    await jump(page, Math.round(bottom * f));
    await page.waitForTimeout(150);
  }
  expect(await flashes(page)).toEqual([]);
  expect(await s.locator(".oh-flash").evaluateAll((fs) => fs.filter((f) => getComputedStyle(f).opacity !== "0").length)).toBe(0);
  await expect(s.locator("video[src]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

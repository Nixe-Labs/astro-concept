import { test, expect, type Page } from "@playwright/test";

// The opening: on a fresh visit Astro rolls in over the bright studio and the headline is drafted in its wake, then the
// page is handed back; any tap, wheel or key skips to the finished hero. How long it runs depends on the device (the
// live roll, or Astro simply in place where the 3D is late or a still), so these don't time it.

/**
 * A fresh opening, the page up, then `act` (a tap, wheel or key). Whether that landed while the opening still ran is
 * noted in the page before the site's own listeners see it; a run starved of CPU can end the opening first (then the
 * input is just ordinary scrolling), so such runs are tried again.
 */
async function skipWhileRunning(page: Page, act: () => Promise<void>) {
  await page.addInitScript(() => {
    for (const t of ["pointerdown", "wheel", "keydown"])
      addEventListener(t, () => ((window as unknown as { __skipAt?: string }).__skipAt ??= document.documentElement.dataset.intro), { capture: true, once: true });
  });
  for (let tries = 0; tries < 4; tries++) {
    await page.goto("/?intro=1", { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".st[data-mode]", { state: "attached" }); // the page is up: the stage has chosen
    await act();
    if (await page.evaluate(() => (window as unknown as { __skipAt?: string }).__skipAt === "1")) return;
  }
  throw new Error("never landed the input while the opening ran");
}

/** Every line of the hero headline is fully shown: its words' clip cuts nothing off on the right. */
const headlineWhole = (page: Page) =>
  page.locator("#st-hero-t .ui-rack__fill").evaluateAll((els) => els.length > 0 && els.every((el) => {
    const c = getComputedStyle(el).clipPath;
    return c === "none" || /^inset\(\S+ (?:-[\d.]+px|calc\(0% - [\d.]+px\))/.test(c);
  }));

test("the opening covers nothing: no letterbox, no timecode, no skip button", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-intro", "1");
  const centre = await page.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest("#main"));
  expect(centre, "the studio itself is what's on screen").toBe(true);
  await expect(page.locator(".in")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Skip intro" })).toHaveCount(0);
});

test("a fresh visit ends on the whole headline and hands the page back", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-intro", "1");
  // software-rendered 3D under a parallel run can starve the page's timers for well over 10 s
  await expect(html).toHaveAttribute("data-intro", "0", { timeout: 30_000 });
  await expect(html).not.toHaveClass(/is-locked/);
  await expect.poll(() => headlineWhole(page), { timeout: 5000 }).toBe(true);
  // its name, as a screen reader hears it (the raw text also holds each word's outline copy)
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(/^The future of /);
  await expect(page.locator("#top").getByRole("link", { name: "Book your event" })).toBeVisible();
});

test("any key skips to the finished hero", async ({ page }) => {
  await page.goto("/?intro=1", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-intro", "1");
  await page.keyboard.press("Space"); // noted even before hydration, acted on once the page is up
  await expect(page.locator("html")).toHaveAttribute("data-intro", "0", { timeout: 3000 });
  // the headline takes about 1.5 s, but software-rendered 3D starting up under a parallel run can hold the page's thread
  // (and its animations) for over 10 s
  await expect.poll(() => headlineWhole(page), { timeout: 30_000 }).toBe(true);
  await expect(page.locator("#top .st-hero__sub")).toBeVisible();
});

test("a key or wheel that skips the opening doesn't scroll the page", async ({ page, isMobile }) => {
  for (const how of isMobile ? ["key"] : ["key", "wheel"]) {
    await skipWhileRunning(page, () => (how === "key" ? page.keyboard.press("Space") : page.mouse.wheel(0, 600)));
    await expect(page.locator("html")).toHaveAttribute("data-intro", "0");
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => Math.round(scrollY)), `${how}: still at the top`).toBe(0);
    await expect(page.locator("#top")).not.toHaveAttribute("data-past");
  }
});

test("the tap that skips the opening presses nothing underneath it", async ({ page }) => {
  // a tap where the (still invisible) booking button sits
  await skipWhileRunning(page, async () => {
    const box = (await page.locator("#top").getByRole("link", { name: "Book your event" }).boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  });
  await expect(page.locator("html")).toHaveAttribute("data-intro", "0", { timeout: 5000 });
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => ({ y: Math.round(scrollY), hash: location.hash }))).toEqual({ y: 0, hash: "" });
});

test("on a still-image device Astro is simply there, the headline drafts in and the page unlocks", async ({ page }) => {
  await page.goto("/?tier=light", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-intro", "0", { timeout: 5000 });
  // it did play (it hands back as soon as the page is up, so it may be over before it can be seen running)
  expect(await page.evaluate(() => sessionStorage.getItem("astro:intro-played"))).toBe("1");
  await expect(page.locator(".st-canvas__still")).toBeVisible();
  await expect.poll(() => headlineWhole(page), { timeout: 5000 }).toBe(true);
});

test("reduced motion never plays it", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-intro", "0");
  await expect(page.locator("html")).toHaveAttribute("data-tier", "calm");
  // calm gets the still of Astro, not the live scene
  await expect(page.locator(".st-canvas__still")).toBeVisible();
  await expect(page.locator(".st-canvas canvas")).toHaveCount(0);
  await ctx.close();
});

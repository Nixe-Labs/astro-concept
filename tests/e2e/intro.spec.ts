import { test, expect, type Page } from "@playwright/test";
import { INTRO_KEY } from "../../src/lib/session";

type Watch = { shown: boolean; run: number; end: number; input: number; flash: number };

// Timed in the page (ms from navigation start), so test-runner lag on a busy machine doesn't count: was the overlay
// ever on screen, when did its countdown start (Intro mounting), when did the first tap/key land, when did it hand
// over to the page, how white the camera flash got. Mount and hand-over are stamped as they happen, not on the next
// frame a busy main thread delays.
const watch = (page: Page) =>
  page.addInitScript(() => {
    const w = { shown: false, run: 0, end: 0, input: 0, flash: 0 };
    (window as unknown as { __in: Watch }).__in = w;
    const stamp = () => (w.input ||= performance.now());
    addEventListener("pointerdown", stamp, true);
    addEventListener("keydown", stamp, true);
    new MutationObserver((records) => {
      if (!w.run && document.querySelector(".in.is-run")) w.run = performance.now();
      if (w.run && !w.end && document.documentElement.dataset.intro === "0") w.end = performance.now();
      // the flash as GSAP writes it, not as sampled per frame: traced runs can go a second without one
      for (const r of records) {
        const el = r.target as HTMLElement;
        if (el.classList.contains("sh-flash")) w.flash = Math.max(w.flash, Number(el.style.opacity));
      }
    }).observe(document, { subtree: true, attributeFilter: ["class", "data-intro", "style"] });
    const tick = () => {
      const el = document.querySelector(".in");
      if (el && getComputedStyle(el).display !== "none") w.shown = true;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
const watched = (page: Page) => page.evaluate(() => (window as unknown as { __in: Watch }).__in);

const handedOver = async (page: Page) => {
  await expect(page.locator("html")).toHaveAttribute("data-intro", "0");
  await expect(page.locator("html")).not.toHaveClass(/is-locked/);
};

// The dev server shared by ten parallel builders can take seconds to hydrate; the countdown starts on hydration.
const HYDRATE = { timeout: 10_000 };

for (const query of ["?intro=1", "?intro=1&tier=light"]) {
  test(`plays on load (${query}), then hands over to the page within 4 s`, async ({ page }) => {
    await watch(page);
    await page.goto(`/lab/intro/${query}`, { waitUntil: "domcontentloaded" });
    const overlay = page.locator(".in");
    await expect(overlay).toBeVisible();
    await expect(page.getByRole("button", { name: /skip/i })).toBeVisible();
    await expect(page.locator(".in.is-run")).toBeAttached(HYDRATE);
    await expect(overlay).toBeHidden({ timeout: 8000 });
    await handedOver(page);
    const w = await watched(page);
    expect(w.end - w.run).toBeGreaterThan(1400); // the countdown really ran before its flash…
    expect(w.end - w.run).toBeLessThan(4000); // …and handed over
    // …once per session: the head script won't play it on this tab's next visit home
    expect(await page.evaluate((key) => sessionStorage.getItem(key), INTRO_KEY)).toBe("1");
  });
}

test("a tap on Skip before the page hydrates is kept, and skips the moment it does", async ({ page }, info) => {
  await watch(page);
  // hold the page's scripts until the tap has landed, so it lands on the server HTML alone
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  await page.route(/\/_next\/static\/.+\.js/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/lab/intro/?intro=1", { waitUntil: "commit" });
  const skip = page.getByRole("button", { name: /skip/i });
  if (info.project.use.hasTouch) await skip.tap();
  else await skip.click();
  release();
  await expect(page.locator(".in.is-run")).toBeAttached(HYDRATE);
  await expect(page.locator(".in")).toBeHidden({ timeout: 3000 });
  await handedOver(page);
  const w = await watched(page);
  // (input 0: the page reloaded after the tap, e.g. a dev-server rebuild, so this run proves nothing either way)
  expect(w.input > 0 && w.input < w.run, "the tap landed on this page, before it hydrated").toBe(true);
  expect(w.end - w.run, "handed over within 1 s of hydrating").toBeLessThan(1000);
  expect(w.flash, "through the camera flash, not a cut").toBeGreaterThan(0.2);
});

for (const how of ["the Skip button", "a tap on the overlay", "any key"] as const) {
  test(`${how} skips straight to the flash, in under 1 s`, async ({ page }, info) => {
    await watch(page);
    await page.goto("/lab/intro/?intro=1", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".in.is-run")).toBeVisible(HYDRATE);
    await page.evaluate(() => {
      // hold the countdown so only the skip can end it early (its fallback timer still runs, ~2.6 s from mount)
      document.querySelector(".in")!.getAnimations({ subtree: true }).forEach((a) => a.pause());
      document.addEventListener("click", () => ((window as unknown as { __fell: number }).__fell = 1));
    });
    const target = how === "the Skip button" ? page.getByRole("button", { name: /skip/i }) : page.locator(".in");
    if (how === "any key") await page.keyboard.press("Escape");
    else if (info.project.use.hasTouch) await target.tap();
    else await target.click();
    await expect(page.locator(".in")).toBeHidden({ timeout: 3000 });
    await handedOver(page);
    const w = await watched(page);
    expect(w.input - w.run, "the input landed while the countdown was held").toBeLessThan(1600);
    expect(w.end - w.input).toBeLessThan(1000);
    // the tap that skipped must not land on whatever the overlay was covering (a hero CTA, say)
    expect(await page.evaluate(() => (window as unknown as { __fell?: number }).__fell)).toBeUndefined();
  });
}

for (const query of ["?intro=0", "?intro=1&tier=calm"]) {
  test(`never shows with ${query}`, async ({ page }) => {
    await watch(page);
    await page.goto(`/lab/intro/${query}`);
    await expect(page.locator(".in")).toBeAttached(); // in the server HTML, hidden by CSS alone
    await page.waitForTimeout(2500);
    expect((await watched(page)).shown).toBe(false);
    await handedOver(page);
  });
}

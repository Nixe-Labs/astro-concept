import { test, expect, type Page } from "@playwright/test";

// Moments: their photos fly in and settle into a ring that turns as you scroll past; calm devices get a plain grid.

/**
 * Scrolls so the top of Moments sits `screens` screens above the top of the viewport. Where smooth scrolling runs
 * (fine pointers) it owns the position and undoes a programmatic jump mid-glide, so there the wheel does it, as a
 * visitor would.
 */
async function intoMoments(page: Page, screens: number) {
  const { delta, smooth } = await page.evaluate((k) => ({
    delta: document.getElementById("moments")!.getBoundingClientRect().top + innerHeight * k,
    smooth: document.documentElement.classList.contains("lenis"),
  }), screens);
  if (!smooth) return page.evaluate((d) => window.scrollBy(0, d), delta);
  await page.mouse.move(640, 360);
  await page.mouse.wheel(0, delta);
}

test("Moments takes one screen", async ({ page }) => {
  await page.goto("/?tier=full&intro=0");
  expect(await page.locator("#moments").evaluate((el) => el.getBoundingClientRect().height / innerHeight)).toBeLessThanOrEqual(1.05);
});

test("Open the gallery opens the viewer", async ({ page }) => {
  // the grid's button (light tier): no WebGL needed, and it's the version keyboard users rely on most
  await page.goto("/?tier=light&intro=0#moments");
  await page.getByRole("button", { name: "Open the gallery" }).click();
  const viewer = page.getByRole("dialog");
  await expect(viewer).toBeVisible();
  await expect(viewer).toContainText("01 /");
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
});

test("calm visitors get the grid, not the deck", async ({ page }) => {
  await page.goto("/?tier=calm&intro=0");
  const moments = page.locator("#moments");
  await expect(moments.locator("canvas")).toHaveCount(0);
  expect(await moments.locator(".mo-grid img").count()).toBeGreaterThanOrEqual(20);
  expect(await moments.evaluate((el) => el.getBoundingClientRect().height / innerHeight)).toBeLessThan(3);
});

test("a link to #steps lands past the deck", async ({ page }) => {
  await page.goto("/?intro=0#steps");
  await expect(page.locator("#steps")).toBeInViewport();
});

test("on a landscape phone the copy fits the section", async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await page.goto("/?tier=full&intro=0");
  const button = page.getByRole("button", { name: "Open the gallery" });
  await expect(async () => {
    await intoMoments(page, 0);
    const r = await button.evaluate((el) => {
      const s = document.getElementById("moments")!.getBoundingClientRect();
      return { bottom: el.getBoundingClientRect().bottom, top: s.top, end: s.bottom };
    });
    expect(Math.abs(r.top)).toBeLessThan(4); // the section at the top of the screen
    expect(r.bottom).toBeLessThanOrEqual(r.end);
  }).toPass({ timeout: 15_000 });
});

import { test, expect } from "@playwright/test";

// A phone that blocks autoplay (Low Power Mode, in-app browsers) still shows finished frames.
test("posters carry the page when the browser refuses to autoplay", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      return Promise.reject(new DOMException("blocked", "NotAllowedError"));
    };
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await page.goto("/weddings/?tier=full");
  const hero = page.locator(".op-hero");
  const poster = hero.locator(".ui-video__poster");
  await expect(poster).toHaveCount(1);
  await expect.poll(() => poster.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
  // autoplay was refused, so the clip offers tap-to-play instead of a black box
  await expect(hero.locator(".ui-video__play")).toHaveCount(1);
  expect(errors).toEqual([]);
});

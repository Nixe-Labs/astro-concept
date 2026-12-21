import { test, expect } from "@playwright/test";

// Review Focus 2: a phone that blocks autoplay (Low Power Mode, in-app browsers) still shows finished frames.
test("posters carry the page when the browser refuses to autoplay", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      return Promise.reject(new DOMException("blocked", "NotAllowedError"));
    };
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  const res = await page.goto("/lab/shell/?tier=full");
  test.skip(res?.status() === 404, "lab routes exist only under next dev");

  const media = page.locator("#lab-media");
  await media.scrollIntoViewIfNeeded();
  const posters = media.locator(".ui-video__poster");
  await expect(posters).toHaveCount(2);
  for (const p of await posters.all()) {
    await expect.poll(() => p.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
  }
  // autoplay was refused, so each clip offers tap-to-play instead of a black box
  await expect(media.locator(".ui-video__play")).toHaveCount(2);
  expect(errors).toEqual([]);
});

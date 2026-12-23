import { test, expect } from "@playwright/test";

// Scrolling stays cheap: nothing restyles the whole page on every frame (it made the site jitter).

test("scrolling never writes a page-wide style variable", async ({ page, isMobile }) => {
  test.skip(!!isMobile, "smooth scrolling (and what rode on it) only runs on fine pointers");
  await page.goto("/?intro=0");
  await page.mouse.move(700, 450);
  for (let i = 0; i < 20; i++) {
    await page.mouse.wheel(0, 140);
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => document.documentElement.style.cssText)).not.toContain("--wd");
});

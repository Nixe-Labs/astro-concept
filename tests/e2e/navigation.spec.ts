import { test, expect, type Page } from "@playwright/test";

// Review Focus: moving between pages and back never replays the opening or leaves the iris shut over the page.

/** Nothing covers the page: the centre of the screen is the page itself. */
const uncovered = (page: Page) =>
  page.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest("#main, footer"));

test("there and back: the opening plays once and nothing is left covering the page", async ({ page }) => {
  await page.goto("/");
  // the opening hands back within a few seconds of the page coming up; a parallel run can be slow to get it up at all
  await expect(page.locator("html")).toHaveAttribute("data-intro", "0", { timeout: 30_000 });
  await expect(page.locator("html")).not.toHaveClass(/is-locked/); // the opening has handed the page back

  await page.locator("footer").getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
  await expect.poll(() => uncovered(page)).toBe(true);

  await page.goBack();
  await expect(page.locator("#top")).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-intro", "1");
  await expect.poll(() => uncovered(page)).toBe(true);

  await page.goForward();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
  await expect.poll(() => uncovered(page)).toBe(true);
});

test("a page change opens at the top, even from deep in home", async ({ page }) => {
  await page.goto("/?intro=0");
  await page.locator("#occasions").scrollIntoViewIfNeeded();
  await page.locator("#occasions").getByRole("link", { name: /^Weddings\b/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(/Every table/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
});

test("scrolling before the page is up isn't undone when it comes up", async ({ page }) => {
  await page.goto("/?tier=light&intro=0", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => window.scrollTo({ top: 3000, behavior: "instant" }));
  await page.waitForSelector(".xr-astro defs", { state: "attached" }); // the page is up (its drawings are laid down)
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => Math.round(scrollY))).toBeGreaterThan(2500);
});

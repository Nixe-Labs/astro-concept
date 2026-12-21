import { test, expect, type Page } from "@playwright/test";

// Review Focus: moving between pages and back never replays the opening or leaves the iris shut over the page.

/** Nothing covers the page: the centre of the screen is the page itself. */
const uncovered = (page: Page) =>
  page.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest("#main, footer"));

test("there and back: the opening plays once and nothing is left covering the page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-intro", "0", { timeout: 15_000 });
  await expect(page.locator("html")).not.toHaveClass(/is-locked/); // the opening has handed the page back

  await page.locator("footer").getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
  await expect.poll(() => uncovered(page)).toBe(true);

  await page.goBack();
  await expect(page.locator("#top")).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-intro", "1");
  await expect(page.locator(".in")).toBeHidden();
  await expect.poll(() => uncovered(page)).toBe(true);

  await page.goForward();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
  await expect.poll(() => uncovered(page)).toBe(true);
});

test("a page change opens at the top, even from deep in home", async ({ page }) => {
  await page.goto("/?intro=0");
  await page.locator("#occasions").scrollIntoViewIfNeeded();
  await page.locator("#occasions").getByRole("link", { name: "Weddings", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every table");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
});

import { test, expect } from "@playwright/test";

// The opening: plays on a fresh visit, hands the page back with the hero up, and any key or tap skips it.

// The head script decides before first paint, so the opening is up as soon as the HTML is; how long it runs depends on
// the device (the live shot, or a short cut to the flash where the 3D falls back to a still), so these don't time it.

test("a fresh visit plays the opening, then hands over to the hero", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-intro", "1");
  await expect(page.getByRole("button", { name: "Skip intro" })).toHaveCount(1);
  // the 3D scene gets 4 s to draw, the shot runs about 5 s; either way the page comes back
  await expect(html).toHaveAttribute("data-intro", "0", { timeout: 15_000 });
  await expect(html).not.toHaveClass(/is-locked/);
  await expect(page.locator(".in")).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("The future of");
  await expect(page.locator("#top").getByRole("link", { name: "Book your event" })).toBeVisible();
});

test("any key skips straight to the hero", async ({ page }) => {
  await page.goto("/?intro=1", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-intro", "1");
  await page.keyboard.press("Space"); // noted even before hydration, acted on once the page is up
  await expect(page.locator("html")).toHaveAttribute("data-intro", "0", { timeout: 3000 });
  await expect(page.locator("#top .st-hero__sub")).toBeVisible();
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

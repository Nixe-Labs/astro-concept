import { test, expect, type Page } from "@playwright/test";

// Astro drawn from its own shape: X-ray line drawings that draw themselves in once, on the night sections in white and on
// the steps in ink. Decorative (the words beside them say the same).

const dashoffset = (page: Page, sel: string) =>
  page.locator(sel).first().evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset));

test("Included shows Astro pulled apart, its parts named in their words", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const drawing = page.locator("#included .xr-astro");
  await expect(drawing).toHaveCount(1);
  await expect(drawing).toHaveAttribute("aria-hidden", "true");
  await expect(drawing.locator(".xr-astro__call")).toHaveText(["Interacting with guests", "Personalised welcome screen", "Unlimited instant prints", "Roaming coverage"]);
});

test("a drawing draws itself in once it's on screen", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  expect(await dashoffset(page, "#included .xr-astro__front"), "not drawn before it's seen").toBe(1);
  await expect(async () => {
    await page.locator("#included .xr-astro").scrollIntoViewIfNeeded();
    await expect.poll(() => dashoffset(page, "#included .xr-astro__front"), { timeout: 4000 }).toBe(0);
  }).toPass({ timeout: 15_000 });
});

test("each step has its drawing", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await expect(page.locator("#steps .gs-step .xr-astro")).toHaveCount(4);
});

test("reduced motion shows the drawings already drawn", async ({ page }) => {
  await page.goto("/?tier=calm&intro=0");
  expect(await dashoffset(page, "#steps .xr-astro__front")).toBe(0);
});

test("without JavaScript no drawing box stands empty", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  const empty = await page.locator(".xr-astro").evaluateAll((els) => els.filter((el) => el.getClientRects().length && !el.querySelector("path, use")).length);
  expect(empty).toBe(0);
  await ctx.close();
});

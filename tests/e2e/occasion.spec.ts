import { test, expect, type Page } from "@playwright/test";
import { reviews } from "../../src/lib/content";

// The occasion template, on its first real route.
const PAGE = "/weddings/";
// `next dev` broadcasts any file's compile error to every open page and other scenes are mid-edit on the same
// server: ignore such an error only when it names another file or route, never when it names this page
const devNoise = (text: string, url = "") =>
  /Module not found|status of 500/.test(text) && /\//.test(text + url) &&
  !/weddings|occasion|op[._]css|Reviews|Lightbox|LitFrame/i.test(text + url);
let errors: string[] = [];

async function open(page: Page) {
  page.on("console", (m) => m.type() === "error" && !devNoise(m.text(), m.location().url) && errors.push(m.text()));
  page.on("pageerror", (e) => !devNoise(e.message) && errors.push(e.message));
  const res = await page.goto(PAGE);
  expect(res?.status()).toBe(200);
}

test.beforeEach(() => {
  errors = [];
});
test.afterEach(() => {
  expect(errors, "no console errors").toEqual([]);
});

test("the hero: the wedding line as the page's only h1, and its booking CTA", async ({ page }) => {
  await open(page);
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveCount(1);
  // its name as a screen reader hears it (the raw text also holds each word's outline copy)
  await expect(h1).toHaveAccessibleName(/Every table, every dance, every\s+laugh/);
  const hero = page.locator("section").filter({ has: h1 });
  await expect(hero.getByRole("link", { name: "Book your wedding" })).toHaveAttribute("href", /\/\?type=weddings#book$/);
  await expect(hero.getByRole("link", { name: "See the night" })).toHaveAttribute("href", "#night");
  await expect(page.locator("#night")).toHaveCount(1);
});

test("only the wedding reviews: Themiya, Shelly Kar and Tanila", async ({ page }) => {
  await open(page);
  // the page's text without its scripts (the RSC payload is data, not page copy)
  const text = await page.locator("body").evaluate((b) => {
    const c = b.cloneNode(true) as HTMLElement;
    c.querySelectorAll("script").forEach((s) => s.remove());
    return c.textContent ?? "";
  });
  const mine = reviews.filter((r) => r.occasions.includes("weddings")).map((r) => r.name);
  expect(mine).toEqual(["Themiya Dissanayake", "Shelly Kar", "Tanila de Silva"]);
  for (const r of reviews) {
    if (mine.includes(r.name)) expect(text, r.name).toContain(r.name);
    else expect(text, r.name).not.toContain(r.name);
  }
});

test("the contact sheet: the first frame opens the lightbox, Escape closes it", async ({ page }) => {
  await open(page);
  const first = page.locator("#gallery").getByRole("button").first();
  await first.scrollIntoViewIfNeeded();
  await first.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("no console errors through the whole page", async ({ page }) => {
  await open(page);
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= h; y += 500) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(90);
  }
  await page.waitForTimeout(800);
  // and "up next" lists every other occasion: a published page opens, the rest go to booking with their type
  const next = page.locator(".oc--next");
  await expect(next.getByRole("link")).toHaveCount(3);
  await expect(next.getByRole("link", { name: /^Corporate\b/ })).toHaveAttribute("href", /\/\?type=corporate#book$/);
});

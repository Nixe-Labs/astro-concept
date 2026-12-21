import { test, expect, type Locator, type Page } from "@playwright/test";
import { inclusions, inclusionsLabel, inclusionsTitle, pricingNote, steps } from "../../src/lib/content";

// Scene 9, the run sheet (spec §7.9), on its dev-only lab route.
const LAB = "/lab/run/";

async function open(page: Page, query = "") {
  const errors: string[] = [];
  // `next dev` broadcasts any file's compile error to every open page; other scenes are mid-edit on the same server.
  // Only that broadcast is ignored: a 500 on any of this page's own requests still fails the test.
  const devNoise = /Module not found/;
  page.on("console", (m) => m.type() === "error" && !devNoise.test(m.text()) && errors.push(m.text()));
  page.on("pageerror", (e) => !devNoise.test(e.message) && errors.push(e.message));
  const res = await page.goto(LAB + query);
  // the static export has no lab routes; under `next dev` (E2E_BASE) a missing lab is a real failure
  test.skip(res?.status() === 404 && !process.env.E2E_BASE, "lab routes exist only under next dev");
  return errors;
}

/** Put an element's top at a fraction of the viewport height, instantly (no smooth scroll). */
const topAt = (el: Locator, f: number) =>
  el.evaluate((n, f) => {
    window.scrollTo({ top: scrollY + n.getBoundingClientRect().top - innerHeight * f, behavior: "instant" });
  }, f);
const toBottom = (page: Page) =>
  page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));

test("the sheet carries the title, the four steps in their blocks, all eleven inclusions and the pricing note", async ({ page }) => {
  const errors = await open(page);
  const how = page.locator("#how");
  await expect(how).toHaveAttribute("data-cue", "work");
  await expect(how.getByRole("heading", { level: 2, name: inclusionsTitle })).toHaveCount(1);
  for (const s of steps) await expect(how.getByRole("heading", { name: s.title, exact: true })).toHaveCount(1);
  for (const s of steps) await expect(how).toContainText(s.copy);
  for (const when of ["Before doors", "Doors open", "After"]) await expect(how).toContainText(when);
  await expect(how.getByRole("heading", { name: inclusionsLabel })).toHaveCount(1);
  const items = how.locator(".rs-list li");
  await expect(items).toHaveCount(inclusions.length);
  await expect(items).toHaveText([...inclusions]);
  await expect(how).toContainText(pricingNote);
  // the sheet holding the middle of the screen relights the room to the cool work light
  await topAt(how.locator(".rs-label"), 0.5);
  await expect(page.locator("html")).toHaveAttribute("data-cue", "work");
  expect(errors).toEqual([]);
});

test("Get a quote goes to the booking form", async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator("#how").getByRole("link", { name: /get a quote/i })).toHaveAttribute("href", /#book$/);
  expect(errors).toEqual([]);
});

test("ticks draw in as rows cross ~70% of the screen; the stamp lands at the end", async ({ page }) => {
  const errors = await open(page);
  const how = page.locator("#how");
  const ticks = how.locator("[data-ticked]");
  const stamp = how.locator(".rs-stamp");
  await expect(ticks).toHaveCount(steps.length + inclusions.length);
  await page.waitForTimeout(600); // hydrated and triggers built

  // nothing ticked while the sheet sits below the line
  for (const t of await ticks.all()) await expect(t).toHaveAttribute("data-ticked", "false");
  await expect(stamp).toBeHidden();

  // the line sits at ~70% of the screen: the first step just below it stays unticked, just above it ticks,
  // while the last inclusion, still far below, waits and there is no stamp yet
  await topAt(ticks.first(), 0.78);
  await page.waitForTimeout(400);
  await expect(ticks.first()).toHaveAttribute("data-ticked", "false");
  await topAt(ticks.first(), 0.62);
  await expect(ticks.first()).toHaveAttribute("data-ticked", "true");
  await expect(ticks.last()).toHaveAttribute("data-ticked", "false");
  await expect(stamp).toBeHidden();

  // straight to the stamp, mid-screen (a jump past every row still ticks them all), then the stamp thunks on
  await topAt(stamp, 0.5);
  await expect(async () => {
    for (const t of await ticks.all()) await expect(t).toHaveAttribute("data-ticked", "true", { timeout: 100 });
  }).toPass({ timeout: 10_000 });
  await expect(how).toHaveAttribute("data-stamped", "true");
  await expect(stamp).toBeVisible();
  await expect(stamp).toHaveCSS("opacity", "1"); // the thunk has finished
  expect(errors).toEqual([]);
});

test("a jump past the sheet (deep link to #book, restored scroll) stamps it out of sight: no thunk, no shake", async ({ page }) => {
  const errors = await open(page);
  const how = page.locator("#how");
  const stamp = how.locator(".rs-stamp");
  await page.waitForTimeout(600); // hydrated and triggers built
  await toBottom(page);
  await expect(how).toHaveAttribute("data-stamped", "set", { timeout: 10_000 });
  expect(await stamp.evaluate((n) => n.getBoundingClientRect().bottom)).toBeLessThan(0); // it landed above the screen
  // neither CSS animation ran (sound.tick() only plays with the thunk)
  const played = await how.evaluate((n) =>
    [n.querySelector(".rs-stamp")!, n.querySelector(".rs-board")!].flatMap((e) =>
      e.getAnimations().map((a) => (a as CSSAnimation).animationName)));
  expect(played).toEqual([]);
  // scrolling back up finds the finished sheet
  await topAt(stamp, 0.5);
  await expect(stamp).toBeVisible();
  await expect(stamp).toHaveCSS("opacity", "1");
  for (const t of await how.locator("[data-ticked]").all()) await expect(t).toHaveAttribute("data-ticked", "true");
  expect(errors).toEqual([]);
});

test("calm: every tick drawn and the stamp present on load, without scrolling", async ({ page }) => {
  const errors = await open(page, "?tier=calm");
  const how = page.locator("#how");
  const ticks = how.locator("[data-ticked]");
  await expect(ticks).toHaveCount(steps.length + inclusions.length);
  for (const t of await ticks.all()) await expect(t).toHaveAttribute("data-ticked", "true");
  await expect(how.locator(".rs-stamp")).toBeVisible();
  await expect(how.locator(".rs-stamp")).toHaveCSS("opacity", "1");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(errors).toEqual([]);
});

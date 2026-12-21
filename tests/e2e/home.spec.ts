import { test, expect, type Page } from "@playwright/test";

// Home, assembled (spec §7): every scene in order, and whole scrolls that break nothing on either device.
const ORDER = ["top", "floor", "overheard", "print", "occasions", "reviews", "reels", "how", "book"];
// `next dev` broadcasts any file's compile error to every open page
const devNoise = /Module not found|status of 500|Failed to compile/;

function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (e) => !devNoise.test(e.message) && problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && !devNoise.test(m.text()) && problems.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  return problems;
}

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/** Scrolls top to bottom in screen-sized steps (the page grows as scenes pin), checking width at every stop. */
async function scrollThrough(page: Page) {
  const wide: string[] = [];
  for (let y = 0; ; ) {
    y += await page.evaluate(() => Math.round(innerHeight * 0.7));
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(120);
    const over = await overflow(page);
    if (over > 1) wide.push(`${over}px wider at y=${y}`);
    if (y >= (await page.evaluate(() => document.documentElement.scrollHeight - innerHeight))) break;
  }
  return wide;
}

test("the scenes run in the spec's order", async ({ page }) => {
  await page.goto("/?intro=0");
  const ids = await page.locator(ORDER.map((id) => `#${id}`).join(",")).evaluateAll((els) => els.map((e) => e.id));
  expect(ids).toEqual(ORDER);
});

test("a full scroll: no errors, no missing files, nothing wider than the screen", async ({ page }) => {
  const problems = watch(page);
  await page.goto("/?intro=0");
  expect(await scrollThrough(page)).toEqual([]);
  await expect(page.locator("footer")).toBeInViewport();
  expect(problems).toEqual([]);
});

test("turning the phone and the toolbar resizing mid-page keep the page whole", async ({ page }, info) => {
  test.skip(info.project.name !== "iphone-webkit", "a phone concern");
  const problems = watch(page);
  await page.goto("/?intro=0");
  const portrait = page.viewportSize()!;
  for (const id of ["floor", "print", "reviews", "how"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await page.setViewportSize({ width: portrait.height + 193, height: portrait.width }); // landscape
    await page.waitForTimeout(300);
    await page.setViewportSize({ width: portrait.width, height: portrait.height + 80 }); // toolbar collapsed
    await page.waitForTimeout(300);
    await page.setViewportSize(portrait);
    await page.waitForTimeout(300);
    expect(await overflow(page), `width after turning at #${id}`).toBeLessThanOrEqual(1);
  }
  expect(await scrollThrough(page)).toEqual([]);
  expect(problems).toEqual([]);
});

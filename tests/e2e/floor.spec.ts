import { test, expect, type Locator, type Page } from "@playwright/test";
import { notTypical } from "../../src/lib/content.ts";

// Scene 3, "the corner vs the floor" (spec §7.3), on its dev-only lab route.
const LAB = "/lab/floor/";

const open = async (page: Page, query = "") => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const res = await page.goto(LAB + query);
  test.skip(res?.status() === 404, "lab routes exist only under next dev");
  return errors;
};

const litCount = (tables: Locator) =>
  tables.evaluateAll((els) => els.filter((el) => el.getAttribute("data-lit") === "true").length);

test("the scene carries its title and both captions", async ({ page }) => {
  const errors = await open(page);
  const floor = page.locator("#floor");
  await expect(floor).toHaveCount(1);
  await expect(floor.getByRole("heading", { level: 2, name: notTypical.title })).toHaveCount(1);
  await expect(floor.getByText(notTypical.corner, { exact: true })).toHaveCount(1);
  await expect(floor.getByText(notTypical.floor, { exact: true })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("the scrub lights every table by the end of the pin, and none at its start", async ({ page }) => {
  await open(page);
  const floor = page.locator("#floor");
  const tables = floor.locator("[data-table]");
  await expect.poll(() => tables.count()).toBeGreaterThan(0);
  const total = await tables.count();
  const toSceneTop = () => floor.evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY));

  await toSceneTop();
  await page.waitForTimeout(900);
  expect(await litCount(tables)).toBe(0);

  // the pin adds its scroll length once the scene is built, so keep heading for the (new) bottom
  await expect(async () => {
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    expect(await litCount(tables)).toBe(total);
  }).toPass({ timeout: 15_000 });

  // scrubbing back up puts the lights out again
  await expect(async () => {
    await toSceneTop();
    expect(await litCount(tables)).toBe(0);
  }).toPass({ timeout: 15_000 });
});

test("the title never sits on the room, and the dance floor shows its fine grid", async ({ page }) => {
  await open(page); // iphone-webkit is 393×659: Safari's real viewport with its toolbars
  const floor = page.locator("#floor");
  await expect(floor.locator(".pin-spacer")).toHaveCount(1);
  for (const f of [0, 0.12, 0.25]) {
    await floor.evaluate((el, f) => {
      const box = el.querySelector(".pin-spacer")!.getBoundingClientRect();
      scrollTo(0, box.top + scrollY + f * (box.height - innerHeight));
    }, f);
    await page.waitForTimeout(250);
    const overlaps = await floor.evaluate((el) => {
      const t = el.querySelector(".fp-title")!.getBoundingClientRect();
      const walls = [...el.querySelectorAll(".fp-wall")].map((w) => w.getBoundingClientRect());
      const w = walls.find((r) => r.width > 0)!; // the composition on show
      return t.bottom > w.top && t.top < w.bottom && t.right > w.left && t.left < w.right;
    });
    expect(overlaps, `title over the room at ${f * 100}% of the pin`).toBe(false);
  }
  // the grid is a pattern fill that the stroke-only line style must not override
  const fill = await floor.evaluate((el) => getComputedStyle(el.querySelector('.fp-svg rect[style*="grid"]')!).fill);
  expect(fill).toContain("url(");
});

test("calm tier: no pin, every table already lit", async ({ page }) => {
  await open(page, "?tier=calm");
  const floor = page.locator("#floor");
  const tables = floor.locator("[data-table]");
  await expect.poll(() => tables.count()).toBeGreaterThan(0);
  await expect.poll(() => litCount(tables)).toBe(await tables.count());
  await expect(floor.locator(".pin-spacer")).toHaveCount(0);
});

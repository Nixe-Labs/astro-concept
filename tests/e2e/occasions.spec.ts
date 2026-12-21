import { test, expect, type Locator, type Page } from "@playwright/test";
import { occasions } from "../../src/lib/content";

const LAB = "/lab/occasions/";

async function open(page: Page, query = "") {
  const res = await page.goto(LAB + query);
  // the static export has no lab routes; under `next dev` (E2E_BASE) a missing lab is a real failure
  test.skip(res?.status() === 404 && !process.env.E2E_BASE, "lab routes exist only under next dev");
  return page.locator("#occasions .oc-row");
}

/** Put an element's middle on the middle of the screen, instantly (no smooth scroll). */
const centre = (el: Locator) =>
  el.evaluate((n) => {
    const r = n.getBoundingClientRect();
    window.scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: "instant" });
  });

test("four billing rows in order, each with its subtitle, copy and clip", async ({ page }) => {
  const rows = await open(page);
  await expect(rows).toHaveCount(4);
  await expect(rows.locator("h3")).toHaveText(["Corporate", "Weddings", "Birthdays", "Private & Galas"]);
  const clip = ["corpScanpan", "wedSam2", "mPrintsPile", "galaExpo"];
  for (const [i, o] of occasions.entries()) {
    await expect(rows.nth(i)).toHaveAttribute("data-cue", o.cue);
    await expect(rows.nth(i)).toContainText(o.subtitle);
    await expect(rows.nth(i)).toContainText(o.copy);
    await expect(rows.nth(i).locator(".ui-video__poster")).toHaveAttribute("src", new RegExp(`/${clip[i]}\\.webp$`));
  }
});

test("Weddings opens its page; every row books with its type", async ({ page }) => {
  const rows = await open(page);
  const wed = rows.nth(1);
  await expect(wed.getByRole("link", { name: "Weddings", exact: true })).toHaveAttribute("href", /\/weddings\/$/);
  await expect(wed.getByRole("link", { name: /explore/i })).toHaveAttribute("href", /\/weddings\/$/);
  await expect(wed.getByRole("link", { name: /explore/i })).toHaveAccessibleName("Explore Weddings");
  await expect(rows.nth(0).getByRole("link", { name: /book now/i })).toHaveAttribute("href", /\/\?type=corporate#book$/);
  for (const [i, o] of occasions.entries()) {
    const book = rows.nth(i).getByRole("link", { name: /book now/i });
    await expect(book).toHaveAttribute("href", new RegExp(`/\\?type=${o.slug}#book$`));
    // four "Book now" links: a screen reader's links list must tell them apart
    await expect(book).toHaveAccessibleName(`Book now ${o.title}`);
    // pages that haven't shipped yet only offer booking
    if (!o.live) await expect(rows.nth(i).getByRole("link", { name: /explore/i })).toHaveCount(0);
  }
  // tap targets ≥ 44 px (common brief)
  for (const a of await page.locator("#occasions .oc-row__ctas a").all())
    expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test("the row crossing the middle of the screen relights the page", async ({ page }) => {
  const rows = await open(page);
  // nothing is lit before the scene reaches the middle line, so row 01 gets its own lighting moment
  await expect(page.locator("#occasions .oc-row.is-focus")).toHaveCount(0);
  await centre(rows.nth(1));
  await expect(page.locator("html")).toHaveAttribute("data-cue", "wedding");
  await expect(rows.nth(1)).toHaveClass(/is-focus/);
  await centre(rows.nth(3));
  await expect(page.locator("html")).toHaveAttribute("data-cue", "gala");
  await expect(rows.nth(3)).toHaveClass(/is-focus/);
  await expect(rows.nth(1)).not.toHaveClass(/is-focus/);
  // a row that has racked in stays in after focus moves on (re-renders must not undo it)
  await expect(rows.nth(1).locator(".oc-row__copy")).toHaveCSS("opacity", "1");
});

test("desktop: one sticky frame follows the focused row, and hovering a row relights it", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop layout");
  const rows = await open(page);
  const shown = page.locator(".oc-stage .ui-frame:visible");
  await centre(rows.nth(1));
  await expect(page.locator(".oc-stage__item.is-on")).toHaveAttribute("data-slug", "weddings");
  await expect(shown).toHaveCount(1);
  await expect(page.locator(".oc-row .ui-frame:visible")).toHaveCount(0);
  // hover the visible end of the Corporate row, above the middle line (in steps: a page's first move reports no movement)
  const box = (await rows.nth(0).boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + box.height - 30, { steps: 4 });
  await expect(page.locator("html")).toHaveAttribute("data-cue", "corporate");
  await expect(page.locator(".oc-stage__item.is-on")).toHaveAttribute("data-slug", "corporate");
  await expect(shown).toHaveCount(1);
});

test("content scrolling under a parked mouse doesn't steal the lit row", async ({ page }) => {
  const rows = await open(page);
  const html = page.locator("html");
  await centre(rows.nth(1));
  await expect(html).toHaveAttribute("data-cue", "wedding");
  // WebKit fires a real pointermove with no movement when content scrolls under a resting cursor
  await rows.nth(0).dispatchEvent("pointermove", { pointerType: "mouse", movementX: 0, movementY: 0 });
  await page.waitForTimeout(400); // past the 120 ms hover intent
  await expect(rows.nth(1)).toHaveClass(/is-focus/);
  await expect(html).toHaveAttribute("data-cue", "wedding");
  // a real hover still waiting out its intent is dropped when scrolling moves focus on
  await page.evaluate(() => {
    const r = document.querySelectorAll("#occasions .oc-row");
    r[0].dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", movementX: 4, movementY: 4 }));
    const b = r[2].getBoundingClientRect();
    window.scrollTo({ top: scrollY + b.top + b.height / 2 - innerHeight / 2, behavior: "instant" });
  });
  await page.waitForTimeout(400);
  await expect(rows.nth(2)).toHaveClass(/is-focus/);
  await expect(html).toHaveAttribute("data-cue", "birthday");
});

test("calm: hover leaves the lights alone and every title is lit", async ({ page, isMobile }) => {
  test.skip(isMobile, "hover needs a mouse");
  const rows = await open(page, "?tier=calm");
  await centre(rows.nth(1));
  await expect(page.locator("html")).toHaveAttribute("data-cue", "wedding");
  const box = (await rows.nth(0).boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + box.height - 30);
  await page.waitForTimeout(400);
  await expect(page.locator("html")).toHaveAttribute("data-cue", "wedding");
  for (const t of await rows.locator("h3 a").all()) await expect(t).toHaveCSS("color", "rgb(215, 226, 234)");
});

test("scrolling the whole scene logs no errors (hydration, duplicate morph names)", async ({ page }) => {
  const errors: string[] = [];
  // `next dev` broadcasts any file's compile error to every open page; other scenes are mid-edit on the same server
  const devNoise = /Module not found|status of 500/;
  page.on("console", (m) => m.type() === "error" && !devNoise.test(m.text()) && errors.push(m.text()));
  page.on("pageerror", (e) => !devNoise.test(e.message) && errors.push(e.message));
  const rows = await open(page);
  for (const i of [0, 1, 2, 3]) {
    await centre(rows.nth(i));
    await page.waitForTimeout(250);
  }
  await page.setViewportSize({ width: 1280, height: 800 }); // phone ↔ desktop swaps which frames carry the morph names
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  expect(errors).toEqual([]);
});

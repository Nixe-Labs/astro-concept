import { test, expect, type Page } from "@playwright/test";
import { reviews } from "../../src/lib/content";
import { reviewPhotos } from "../../src/lib/media";

// Scene 7, "What our customers say" (spec §7.7): the print stack, on its dev-only lab route.
const LAB = "/lab/reviews/";
// `next dev` broadcasts any file's compile error to every open page and other scenes are mid-edit on the same
// server: ignore such an error only when it names another file or route, never when it names this scene
const devNoise = (text: string, url = "") =>
  /Module not found|status of 500/.test(text) && /\//.test(text + url) && !/reviews|ReviewStack|rv[._]css/i.test(text + url);
let errors: string[] = [];

async function open(page: Page, query = "", section = "#reviews") {
  page.on("console", (m) => m.type() === "error" && !devNoise(m.text(), m.location().url) && errors.push(m.text()));
  page.on("pageerror", (e) => !devNoise(e.message) && errors.push(e.message));
  const res = await page.goto(LAB + query);
  // the static export has no lab routes; under `next dev` (E2E_BASE) a missing lab is a real failure
  test.skip(res?.status() === 404 && !process.env.E2E_BASE, "lab routes exist only under next dev");
  const stack = page.locator(section).getByRole("region", { name: "Customer reviews" });
  await stack.scrollIntoViewIfNeeded();
  return stack;
}

const counter = (page: Page) => page.locator("#reviews .rv-count");

test.beforeEach(() => {
  errors = [];
});
test.afterEach(() => {
  expect(errors, "no console errors").toEqual([]);
});

test("a labelled carousel of six prints, each a slide", async ({ page }) => {
  const stack = await open(page);
  await expect(page.locator("#reviews")).toHaveAttribute("data-cue", "amber");
  await expect(page.getByRole("heading", { level: 2, name: "What our customers say" })).toHaveText("What our customers say");
  await expect(stack).toHaveAttribute("aria-roledescription", "carousel");
  await expect(page.locator('#reviews [aria-roledescription="slide"]')).toHaveCount(6);
  // only the top print is exposed; the ones under it are inert
  await expect(stack.getByRole("group", { name: "1 of 6" })).toHaveAttribute("aria-roledescription", "slide");
  await expect(stack.getByRole("group")).toHaveCount(1);
});

test("Next, Prev and the arrow keys step through the prints", async ({ page }) => {
  const stack = await open(page);
  await expect(counter(page)).toHaveText("01 / 06");
  await stack.getByRole("button", { name: "Next review" }).click();
  await expect(counter(page)).toHaveText("02 / 06");
  await expect(stack.getByRole("group", { name: "2 of 6" })).toBeVisible();
  await stack.getByRole("button", { name: "Previous review" }).click();
  await expect(counter(page)).toHaveText("01 / 06");
  await stack.focus();
  await page.keyboard.press("ArrowRight");
  await expect(counter(page)).toHaveText("02 / 06");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(counter(page)).toHaveText("06 / 06");
});

test("a tossed print slides back in under the pile; Prev pulls the bottom one back on top", async ({ page }) => {
  const stack = await open(page);
  const prints = page.locator("#reviews .rv-print");
  const x = () => prints.nth(0).locator(".rv-print__toss").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
  const z = () => prints.evaluateAll((els) => els.map((el) => Number(getComputedStyle(el).zIndex)));
  const often = { intervals: [50] }; // the print is off the table for about a second
  await stack.getByRole("button", { name: "Next review" }).click();
  await expect.poll(x, often).toBeLessThan(-50); // off the table…
  await expect.poll(x, often).toBe(0); // …and back
  await expect.poll(async () => (await z())[0]).toBe(1); // at the bottom of the pile
  // Prev lays it straight back on top, sliding in from the side: every x it takes is recorded in the page, since
  // the slide is too quick to be sure of catching from here on a busy machine
  await prints.nth(0).locator(".rv-print__toss").evaluate((el) => {
    const w = window as unknown as { xs: number[] };
    w.xs = [];
    new MutationObserver(() => w.xs.push(new DOMMatrix(getComputedStyle(el).transform).m41)).observe(el, { attributeFilter: ["style"] });
  });
  await stack.getByRole("button", { name: "Previous review" }).click();
  await expect.poll(async () => (await z())[0]).toBe(reviews.length); // on top at once
  await expect.poll(x, often).toBe(0);
  expect(Math.min(...(await page.evaluate(() => (window as unknown as { xs: number[] }).xs)))).toBeLessThan(-50); // in from the side
});

test("every name, full quote and photo description is in the page for screen readers, whichever print is on top", async ({ page }) => {
  const stack = await open(page);
  await stack.getByRole("button", { name: "Next review" }).click();
  const items = page.getByRole("list", { name: "All reviews" }).getByRole("listitem");
  await expect(items).toHaveCount(reviews.length);
  for (const [i, r] of reviews.entries()) {
    await expect(items.nth(i)).toContainText(r.name);
    await expect(items.nth(i)).toContainText(r.context);
    await expect(items.nth(i)).toContainText(r.quote);
    await expect(items.nth(i)).toContainText(`Photo: ${reviewPhotos[i].alt}`); // the print's photo sits in a labelled button
  }
});

test("clicking the top print turns it over, and back", async ({ page }) => {
  const stack = await open(page);
  const top = stack.getByRole("group", { name: "1 of 6" });
  await expect(top).toHaveAttribute("data-flipped", "false");
  await top.click();
  await expect(top).toHaveAttribute("data-flipped", "true");
  await top.click();
  await expect(top).toHaveAttribute("data-flipped", "false");
  // the keyboard turns it too
  await top.getByRole("button").press("Enter");
  await expect(top).toHaveAttribute("data-flipped", "true");
});

test("every quote fits on the back of its print", async ({ page }) => {
  await open(page);
  const over = await page.locator("#reviews .rv-print__quote").evaluateAll((els) =>
    els.filter((el) => el.scrollHeight > el.clientHeight + 1).map((el) => el.textContent?.slice(0, 30)),
  );
  expect(over).toEqual([]);
});

test("dragging the top print far tosses it under the stack; a short drag springs back", async ({ page, isMobile }) => {
  test.skip(isMobile, "mouse drag; touch drags are checked by hand");
  const stack = await open(page);
  const top = stack.getByRole("group", { name: "1 of 6" });
  const b = (await top.boundingBox())!;
  const drag = async (dx: number) => {
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    for (let k = 1; k <= 8; k++) await page.mouse.move(b.x + b.width / 2 + (dx * k) / 8, b.y + b.height / 2 + k);
    await page.mouse.up();
  };
  await drag(40);
  await expect(counter(page)).toHaveText("01 / 06");
  await expect(top).toHaveAttribute("data-flipped", "false"); // a drag is not a tap
  await drag(-260);
  await expect(counter(page)).toHaveText("02 / 06");
  await expect(stack.getByRole("group", { name: "2 of 6" })).toBeVisible();
});

test("touch: a sideways swipe tosses the print; a vertical one scrolls the page and leaves the print be", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "touch gestures are sent through Chromium's CDP");
  const phone = await browser.newContext({ baseURL, viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await phone.newPage();
  const stack = await open(page);
  // the deal-in writes the prints' styles too: let it finish
  await expect(page.locator("#reviews .rv-pile")).toHaveClass(/is-dealt/);
  await expect.poll(() => page.locator("#reviews .rv-print__toss").evaluateAll((els) => els.every((el) => !el.style.transform && !el.style.opacity))).toBe(true);
  const cdp = await phone.newCDPSession(page);
  const swipe = async (dx: number, dy: number) => {
    const b = (await stack.getByRole("group", { name: /^1 of/ }).boundingBox())!;
    const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let k = 1; k <= 10; k++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * k) / 10, y: y + (dy * k) / 10 }] });
      await page.waitForTimeout(16);
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  // a thumb scrolling the page from on top of the print: the page moves, the print isn't picked up at all
  const toss = stack.locator(".rv-print.is-top .rv-print__toss");
  await toss.evaluate((el) => {
    const w = window as unknown as { styles: (string | null)[] };
    w.styles = [];
    new MutationObserver(() => w.styles.push(el.getAttribute("style"))).observe(el, { attributeFilter: ["style"] });
  });
  const y0 = await page.evaluate(() => scrollY);
  await swipe(6, -240);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y0 + 100);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => (window as unknown as { styles: string[] }).styles)).toEqual([]);
  await expect(counter(page)).toHaveText("01 / 06");
  // a sideways swipe throws it
  await stack.scrollIntoViewIfNeeded();
  await swipe(-180, 12);
  await expect(counter(page)).toHaveText("02 / 06");
  await phone.close();
});

test("desktop widths: the title never runs under the pile and keeps to two lines", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop widths");
  await open(page);
  for (const width of [900, 1024, 1180, 1280, 1366, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const got = await page.locator("#reviews").evaluate((s) => {
      const title = s.querySelector(".rv__title")!;
      const [t, p] = [title.getBoundingClientRect(), s.querySelector(".rv-pile")!.getBoundingClientRect()];
      const em = parseFloat(getComputedStyle(title).fontSize);
      return {
        overlap: !(t.right <= p.left || t.bottom <= p.top),
        lines: [...s.querySelectorAll(".ui-rack__line")].map((l) => Math.round(l.getBoundingClientRect().height / em)),
      };
    });
    expect(got, `${width}px`).toEqual({ overlap: false, lines: [1, 1] });
  }
});

test("on an occasion page: only its reviews, with their own photos, id and title", async ({ page }) => {
  const stack = await open(page, "?weddings", "#wedding-reviews"); // the lab swaps this in after mount
  const s = page.locator("#wedding-reviews");
  await expect(s.getByRole("heading", { level: 2 })).toHaveText("What couples and guests say");
  await expect(s.locator('[aria-roledescription="slide"]')).toHaveCount(3);
  await expect(s.locator(".rv-count")).toHaveText("01 / 03");
  for (const r of reviews) {
    if (r.occasions.includes("weddings")) await expect(s).toContainText(r.name);
    else await expect(s).not.toContainText(r.name);
  }
  // photos come from the review's place in the full list: Themiya is review-1, Shelly Kar review-4
  await expect(stack.getByRole("group", { name: "1 of 3" }).locator("img")).toHaveAttribute("src", /review-1\.webp$/);
  await stack.getByRole("button", { name: "Next review" }).click();
  await expect(s.locator(".rv-count")).toHaveText("02 / 03");
  await expect(stack.getByRole("group", { name: "2 of 3" }).locator("img")).toHaveAttribute("src", /review-4\.webp$/);
});

test("calm: no throw, the buttons swap prints and the print turns instantly", async ({ page }) => {
  const stack = await open(page, "?tier=calm");
  await stack.getByRole("button", { name: "Next review" }).click();
  await expect(counter(page)).toHaveText("02 / 06");
  const top = stack.getByRole("group", { name: "2 of 6" });
  await top.click();
  await expect(top).toHaveAttribute("data-flipped", "true");
  await expect(top.locator(".rv-print__card")).toHaveCSS("transition-duration", "0s");
  await expect(top.locator(".rv-print__front")).toHaveCSS("transition-delay", "0s"); // the faces swap at once too
  // nothing was thrown: no print carries a drag offset
  const moved = await page.locator("#reviews .rv-print__toss").evaluateAll((els) => els.filter((el) => el.style.transform).length);
  expect(moved).toBe(0);
});

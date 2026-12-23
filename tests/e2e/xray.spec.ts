import { test, expect, type Page } from "@playwright/test";

// The X-ray view (nixe's): a button turns the page into an engineering drawing of itself; Esc or the button brings it back.

const xray = (page: Page) => page.getByRole("button", { name: "X-ray view", exact: true });

test("the X-RAY button turns the page into a drawing, and Esc brings it back", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await expect(xray(page)).toHaveAttribute("aria-pressed", "false");
  await xray(page).click();
  await expect(page.locator("html")).toHaveClass(/\bxray\b/);
  await expect(xray(page)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).not.toHaveClass(/\bxray\b/);
  await expect(xray(page)).toHaveAttribute("aria-pressed", "false");
});

test("in X-ray, headlines are outlines with a spec tag", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await xray(page).click();
  const fill = page.locator("#oc-t .ui-rack__fill").first();
  await expect(fill).toHaveCSS("-webkit-text-fill-color", "rgba(0, 0, 0, 0)");
  await expect(fill).toHaveCSS("-webkit-text-stroke-width", "1px");
  expect(await page.locator("#oc-t").evaluate((el) => getComputedStyle(el, "::before").content)).toContain("MONA SANS 800");
});

test("in X-ray, photos turn negative", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await xray(page).click();
  await expect(page.locator(".rb img").first()).toHaveCSS("filter", /invert\(1\)/);
});

test("the bar names the section in the middle of the screen", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await xray(page).click();
  await expect(async () => {
    await page.evaluate(() => window.scrollTo({ top: document.getElementById("occasions")!.getBoundingClientRect().top + scrollY, behavior: "instant" }));
    await expect(page.locator(".xr-bar")).toContainText(/occasions/i, { timeout: 1500 });
  }).toPass({ timeout: 15_000 });
});

test("leaving X-ray restores the page", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await xray(page).click();
  await xray(page).click();
  await expect(page.locator(".rb img").first()).toHaveCSS("filter", "none");
  await expect(page.locator("#oc-t .ui-rack__fill").first()).not.toHaveCSS("-webkit-text-fill-color", "rgba(0, 0, 0, 0)");
  await expect(page.locator(".xr-bar")).toHaveCount(0);
});

test("on a phone the X-ray button doesn't cover the Book pill", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the pill sits apart on desktop");
  await page.goto("/?tier=light&intro=0");
  const [a, b] = [await xray(page).boundingBox(), await page.locator(".sh-pill").boundingBox()];
  expect(a && b && (a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y)).toBe(true);
});

test("the X-ray button covers nothing in the hero", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const a = (await xray(page).boundingBox())!;
  for (const el of await page.locator("#top .st-hero__foot > *, #top .st-hero__ctas a").all()) {
    const b = await el.boundingBox();
    if (!b || !b.width) continue;
    expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, (await el.textContent()) ?? "").toBe(true);
  }
});

test("in X-ray the live Astro's parts are named in their words", async ({ page }) => {
  await page.goto("/?tier=full&intro=0");
  await page.waitForSelector(".st-canvas canvas");
  await xray(page).click();
  await expect(page.locator(".st-canvas .xr-part")).toHaveText(["Interacting with guests", "Personalised welcome screen", "Unlimited instant prints", "Roaming coverage"], { timeout: 15_000 });
});

test("in X-ray the still Astro turns negative", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await xray(page).click();
  await expect(page.locator(".st-canvas__still")).toHaveCSS("filter", /invert\(1\)/);
});

test("in X-ray on a still-image device, the rain's headline still shows", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await xray(page).click();
  const [bg, ink] = await page.evaluate(() => [getComputedStyle(document.querySelector(".st-rain__pin")!).backgroundColor, getComputedStyle(document.querySelector(".st-rain__t")!).color]);
  expect(bg).not.toBe(ink);
});

test("Esc in the gallery closes the gallery but stays in X-ray", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await xray(page).click();
  await page.locator(".mo-grid__item").first().click();
  const viewer = page.getByRole("dialog");
  await expect(viewer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(page.locator("html")).toHaveClass(/\bxray\b/);
});

test("the X-ray bar fits a phone's screen", async ({ browser }) => {
  for (const width of [320, 390]) {
    const ctx = await browser.newContext({ viewport: { width, height: 760 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto("/?tier=light&intro=0");
    await page.getByRole("button", { name: "X-ray view", exact: true }).click();
    for (const id of ["top", "steps", "included"]) {
      await page.evaluate((id) => window.scrollTo({ top: document.getElementById(id)!.getBoundingClientRect().top + scrollY, behavior: "instant" }), id);
      await page.waitForTimeout(250);
      const over = await page.locator(".xr-bar").evaluate((bar) => Math.max(...[bar, ...bar.querySelectorAll("*")].map((el) => el.getBoundingClientRect().right)) - innerWidth);
      expect(over, `${width}px at #${id}`).toBeLessThanOrEqual(0);
    }
    await ctx.close();
  }
});

/** Clicks the X-ray switch from inside the page (the one showing), then reads the stage's ink `ms` later. */
const toggleAndRead = (page: Page, ms: number) => page.evaluate(async (ms) => {
  [...document.querySelectorAll<HTMLElement>('button[aria-label="X-ray view"]')].find((b) => b.getClientRects().length)!.click();
  await new Promise((r) => setTimeout(r, ms));
  return document.querySelector<HTMLElement>(".st")!.dataset.theme;
}, ms);

test("in 3D, the hero's words keep their light ink until the studio has lit back past halfway", async ({ page }) => {
  await page.goto("/?tier=full&intro=0");
  await expect(page.locator(".st")).toHaveAttribute("data-mode", "3d");
  await page.waitForSelector(".st-canvas canvas");
  await xray(page).click();
  await expect(page.locator(".st")).toHaveAttribute("data-theme", "dark", { timeout: 10_000 });
  await page.waitForTimeout(2000); // the studio all the way dark
  // the studio takes about a third of a second to light back up past halfway: light words, not dark, until then
  expect(await toggleAndRead(page, 50), "words on the still-dark studio").toBe("dark");
  await expect(page.locator(".st")).toHaveAttribute("data-theme", "light", { timeout: 10_000 });
});

test("in X-ray a headline you scroll to still types its outline in", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await xray(page).click();
  // watched from inside the page, frame by frame: the outline copy shows, part or wholly typed
  const typed = page.evaluate(() => new Promise<boolean>((resolve) => {
    const out = document.querySelector("#oc-t .ui-rack__out")!;
    const t0 = performance.now();
    const look = () => {
      const s = getComputedStyle(out);
      if (s.visibility === "visible" && !/ 100% /.test(s.clipPath)) return resolve(true);
      if (performance.now() - t0 > 12_000) return resolve(false);
      requestAnimationFrame(look);
    };
    look();
  }));
  await expect(async () => {
    await page.evaluate(() => window.scrollTo({ top: document.getElementById("occasions")!.getBoundingClientRect().top + scrollY, behavior: "instant" }));
    await expect(page.locator("#oc-t")).toHaveClass(/is-in/, { timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  expect(await typed).toBe(true);
});

test("leaving from the bar keeps focus on the switch, and the bar's button is named by what it says", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones leave by the header's switch; there's no Esc");
  await page.goto("/?tier=light&intro=0");
  await xray(page).click();
  const exit = page.locator(".xr-bar__exit");
  await expect(exit).toHaveAccessibleName(/^Esc to exit/);
  await exit.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).not.toHaveClass(/\bxray\b/);
  await expect(xray(page)).toBeFocused();
});

test("after a page change in X-ray, the bar names the new page and its buttons show their size", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await xray(page).click();
  await page.locator("#occasions").getByRole("link", { name: /^Weddings\b/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(/Every table/);
  await expect(page.locator(".xr-bar__name")).toContainText(/weddings/i);
  const unsized = () => page.locator(".ui-cta").evaluateAll((els) => els.filter((b) => b.getClientRects().length && !(b as HTMLElement).dataset.xrSize).length);
  await expect.poll(unsized).toBe(0);
});

test("on desktop the X-ray switch comes right after the header in the tab order", async ({ page, isMobile }) => {
  test.skip(isMobile, "on phones it's in the header");
  await page.goto("/?tier=light&intro=0");
  await page.locator(".sh-nav__cta").focus();
  await page.keyboard.press("Tab");
  await expect(xray(page)).toBeFocused();
});

test("on a phone in X-ray, the bar covers none of the live Astro's labels", async ({ page, isMobile }) => {
  test.skip(!isMobile, "on desktop the bar sits at the bottom");
  await page.goto("/?tier=full&intro=0");
  await page.waitForSelector(".st-canvas canvas");
  await xray(page).click();
  await expect(page.locator(".st-canvas .xr-part")).toHaveCount(4, { timeout: 15_000 });
  await page.waitForTimeout(800);
  const covered = await page.evaluate(() => {
    const bar = document.querySelector(".xr-bar")!.getBoundingClientRect();
    return [...document.querySelectorAll(".st-canvas .xr-part")].filter((el) => {
      const r = el.getBoundingClientRect();
      return !(r.right <= bar.left || bar.right <= r.left || r.bottom <= bar.top || bar.bottom <= r.top);
    }).map((el) => el.textContent);
  });
  expect(covered).toEqual([]);
});

test("in X-ray the live labels stay with the hero: they leave as the story's camera moves in", async ({ page }) => {
  await page.goto("/?tier=full&intro=0");
  await page.waitForSelector(".st-canvas canvas");
  await xray(page).click();
  await expect(page.locator(".st-canvas .xr-part").first()).toBeVisible({ timeout: 15_000 });
  // under halfway to the first beat (the hero's words still up), past where Astro stops dancing: the camera has moved in
  // and turned, and labels placed for the hero would sit on the robot
  await expect(async () => {
    await page.evaluate(() => window.scrollTo({ top: document.querySelector(".st")!.getBoundingClientRect().top + scrollY + 0.45 * 0.6 * innerHeight, behavior: "instant" }));
    await expect(page.locator(".st-canvas .xr-part").first()).toBeHidden({ timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  await expect(page.locator(".st-canvas .xr-part")).toHaveCount(4);
  for (const label of await page.locator(".st-canvas .xr-part").all()) await expect(label).toBeHidden();
  await expect(page.locator("#top"), "the hero's words still up").not.toHaveAttribute("data-past", "");
});

test("in X-ray a headline's spec tag covers none of the words above it", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await xray(page).click();
  const covered = await page.evaluate(() => [...document.querySelectorAll(".ui-rack")].flatMap((rack) => {
    const above = rack.previousElementSibling;
    if (!above?.getClientRects().length || !above.textContent?.trim()) return [];
    const tag = getComputedStyle(rack, "::before"), r = rack.getBoundingClientRect();
    const t = { left: r.left + parseFloat(tag.left), bottom: r.bottom - parseFloat(tag.bottom) };
    const box = { ...t, right: t.left + parseFloat(tag.width), top: t.bottom - parseFloat(tag.height) };
    const range = document.createRange();
    range.selectNodeContents(above);
    const w = range.getBoundingClientRect();
    const hit = w.width > 0 && !(box.right <= w.left || w.right <= box.left || box.bottom <= w.top || w.bottom <= box.top);
    return hit ? [`${above.textContent.trim()} ↔ ${rack.getAttribute("aria-label") ?? rack.textContent?.slice(0, 24)}`] : [];
  }));
  expect(covered).toEqual([]);
});

import { test, expect, type Locator, type Page } from "@playwright/test";

// Headlines are drafted (nixe's reveal): an outline types in behind a caret, then the words fill. Nothing bounces.

/** Scrolls so a section's top sits `screens` screens above the viewport's top (the wheel where Lenis glides), and makes
 * sure it got there: on a busy machine a wheel sent while the page is still coming up can be lost. The polls after it
 * allow 10 s: the glide, the reveal's trigger and the ~2 s draft all slow down on a busy machine. */
async function into(page: Page, selector: string, screens: number) {
  const off = () => page.evaluate(([sel, k]) => ({
    delta: document.querySelector(sel as string)!.getBoundingClientRect().top + innerHeight * (k as number),
    smooth: document.documentElement.classList.contains("lenis"),
  }), [selector, screens] as const);
  // a glide still under way would make the next measure, and the wheel sent on it, overshoot: wait for the page to rest
  const rested = () => expect.poll(async () => {
    const y = await page.evaluate(() => scrollY);
    await page.waitForTimeout(120);
    return Math.abs((await page.evaluate(() => scrollY)) - y) < 1;
  }, { timeout: 6000 }).toBe(true).catch(() => {});
  for (let tries = 0; tries < 3; tries++) {
    await rested();
    const { delta, smooth } = await off();
    if (Math.abs(delta) < 12) return;
    // an instant jump on touch: the page's smooth scroll-behavior would animate it, and its re-measuring cancels that
    if (!smooth) await page.evaluate((d) => window.scrollBy({ top: d, behavior: "instant" }), delta);
    else {
      await page.mouse.move(640, 360);
      await page.mouse.wheel(0, delta);
    }
    await expect.poll(async () => Math.abs((await off()).delta), { timeout: 2500 }).toBeLessThan(12).catch(() => {});
  }
}

/** Every word is fully shown: no fill's clip cuts anything off on the right (finished, the right inset reads like
 * "-13px" or "calc(0% - 13px)"). */
const whole = (fills: Locator) =>
  fills.evaluateAll((els) => els.length > 0 && els.every((el) => {
    const c = getComputedStyle(el).clipPath;
    return c === "none" || /^inset\(\S+ (?:-[\d.]+px|calc\(0% - [\d.]+px\))/.test(c);
  }));

test("headlines are drafted: an outline types in, then the words fill", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await into(page, "#occasions", -0.2);
  await expect(page.locator("#oc-t .ui-rack__out")).toHaveCount(4); // one per word: "Perfect for every" / "occasion."
  await expect.poll(() => whole(page.locator("#oc-t .ui-rack__fill")), { timeout: 10_000 }).toBe(true);
});

test("a headline that wraps drafts row by row: no word's ink spans two rows", async ({ page }) => {
  // "Made for your event." and "Ready to make your event" wrap at every size; a caret as tall as three rows is wrong
  await page.goto("/?tier=light&intro=0");
  const spanning = await page.evaluate(() => [...document.querySelectorAll(".ui-rack__ink")]
    .filter((el) => el.getBoundingClientRect().height > parseFloat(getComputedStyle(el).lineHeight) * 1.5)
    .map((el) => el.querySelector(".ui-rack__fill")?.textContent));
  expect(spanning).toEqual([]);
});

test("a finished headline is just its words: the outline copy is gone", async ({ page }) => {
  // left under the words, the stroke's outer half would thicken every finished letter
  await page.goto("/?tier=light&intro=0");
  await into(page, "#occasions", -0.2);
  await expect.poll(() => whole(page.locator("#oc-t .ui-rack__fill")), { timeout: 10_000 }).toBe(true);
  const gone = () => page.locator("#oc-t .ui-rack__out").evaluateAll((els) => els.every((el) => getComputedStyle(el).visibility === "hidden"));
  await expect.poll(gone, { timeout: 6000 }).toBe(true);
});

test("outlines are drawn from cuts without overlapping contours", async ({ page }) => {
  // a variable font keeps each glyph's overlapping contours (an "e"'s bar crossing its bowl) and a stroke draws them all;
  // the outline copy uses static cuts of the same font with those merged
  await page.goto("/?tier=light&intro=0");
  const r = await page.evaluate(async () => {
    await document.fonts.ready;
    const first = (el: Element) => getComputedStyle(el).fontFamily.split(",")[0].trim().replace(/["']/g, "");
    const family = first(document.querySelector("#oc-t .ui-rack__out")!);
    return {
      own: family !== first(document.querySelector("#oc-t .ui-rack__fill")!),
      loaded: [...document.fonts].filter((f) => f.family.replace(/["']/g, "") === family && f.status === "loaded").map((f) => f.weight).sort(),
    };
  });
  expect(r.own, "the outline has its own cut").toBe(true);
  expect(r.loaded).toEqual(["300", "800"]);
});

test("a drafted headline reads once", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await expect(page.getByRole("heading", { name: "Perfect for every occasion." })).toBeAttached();
  for (const out of await page.locator(".ui-rack__out").all()) await expect(out).toHaveAttribute("aria-hidden", "true");
});

test("nothing on the page bounces", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const springy = await page.evaluate(() => [...document.querySelectorAll("*")]
    .filter((el) => { const s = getComputedStyle(el); return /1\.56/.test(s.transitionTimingFunction + s.animationTimingFunction); })
    .map((el) => `${el.tagName}.${String(el.className).slice(0, 40)}`));
  expect(springy).toEqual([]);
});

test("reduced motion shows the words without typing", async ({ page }) => {
  await page.goto("/?tier=calm&intro=0");
  await page.locator("#occasions").scrollIntoViewIfNeeded();
  await expect(page.locator("#oc-t .ui-rack__fill")).toHaveCount(4);
  await expect(page.locator("#oc-t .ui-rack__out").first()).toBeHidden();
  await expect.poll(() => whole(page.locator("#oc-t .ui-rack__fill")), { timeout: 3000 }).toBe(true);
});

test("a beat title drafts again when its beat speaks again", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const beat2 = page.locator(".st-beat").nth(1).locator(".ui-rack__fill");
  for (const k of [2, 1, 2]) {
    await expect(async () => {
      await into(page, ".st", k * 0.6);
      await expect(page.locator(".st-beat.is-in")).toHaveCount(1, { timeout: 2000 });
      await expect(page.locator(".st-beat.is-in").getByRole("heading")).toHaveAccessibleName(k === 2 ? "It snaps." : "It roams.", { timeout: 500 });
    }).toPass({ timeout: 15_000 });
  }
  await expect.poll(() => whole(beat2), { timeout: 4000 }).toBe(true);
});

test("a beat title fades out with its copy when its beat stops speaking", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const title = page.locator(".st-beat").nth(1).locator(".ui-rack");
  await expect(async () => {
    await into(page, ".st", 2 * 0.6);
    await expect(title).toHaveClass(/is-in/, { timeout: 2000 });
  }).toPass({ timeout: 15_000 });
  await expect.poll(() => whole(title.locator(".ui-rack__fill")), { timeout: 4000 }).toBe(true);
  // on to the next beat, watched from inside the page: the moment beat 2 stops speaking, its words are still whole, and a
  // fifth of a second later the title is part-way through fading out (not cut off, not already gone)
  await title.evaluate((el) => {
    (window as unknown as { __fade: Promise<unknown> }).__fade = new Promise((resolve) => {
      const mo = new MutationObserver(() => {
        if (el.classList.contains("is-in")) return;
        mo.disconnect();
        const clips = [...el.querySelectorAll(".ui-rack__fill")].map((f) => getComputedStyle(f).clipPath);
        setTimeout(() => resolve({ clips, mid: Number(getComputedStyle(el).opacity) }), 200);
      });
      mo.observe(el, { attributes: true, attributeFilter: ["class"] });
    });
  });
  await into(page, ".st", 3 * 0.6);
  const { clips, mid } = (await page.evaluate(() => (window as unknown as { __fade: Promise<unknown> }).__fade)) as { clips: string[]; mid: number };
  expect(clips.every((c) => c === "none" || /^inset\(\S+ (?:-[\d.]+px|calc\(0% - [\d.]+px\))/.test(c)), "its words aren't cut off").toBe(true);
  expect(mid, "part-way through fading").toBeGreaterThan(0.05);
  expect(mid, "part-way through fading").toBeLessThan(0.95);
  await expect.poll(() => title.evaluate((el) => Number(getComputedStyle(el).opacity)), { timeout: 2000 }).toBe(0);
});

test("headlines are uppercase, on guide lines that draw in", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await into(page, "#occasions", -0.2);
  await expect(page.locator("#oc-t")).toHaveCSS("text-transform", "uppercase");
  await expect(page.locator("#oc-t"), "the headline was reached and began to draft").toHaveClass(/is-in/, { timeout: 10_000 });
  // each line sits between a cap-height and a baseline rule, drawn in full once the headline has drafted
  const drawn = () => page.locator("#oc-t .ui-rack__line").evaluateAll((lines) => lines.length > 0 && lines.every((l) =>
    ["::before", "::after"].every((p) => {
      const s = getComputedStyle(l, p);
      return s.content !== "none" && (s.transform === "none" || s.transform === "matrix(1, 0, 0, 1, 0, 0)");
    })));
  await expect.poll(drawn, { timeout: 10_000 }).toBe(true);
});

test("on a 320px phone no headline word overflows the screen", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  for (const path of ["/", "/weddings/"]) {
    await page.goto(`${path}?tier=light&intro=0`);
    await page.waitForTimeout(500);
    const over = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth - innerWidth,
      words: [...document.querySelectorAll(".ui-rack__ink")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -0.5 || r.right > innerWidth + 0.5); })
        .map((el) => el.querySelector(".ui-rack__fill")?.textContent),
    }));
    expect(over, path).toEqual({ page: 0, words: [] });
  }
  await ctx.close();
});

test("review quotes read in sentence case, not caps, and stay solid in X-ray", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const quote = page.locator(".rv-quote__text").first();
  await expect(quote).toHaveCSS("text-transform", "none");
  await page.getByRole("button", { name: "X-ray view", exact: true }).click();
  await expect(quote).not.toHaveCSS("-webkit-text-fill-color", "rgba(0, 0, 0, 0)");
});

test("the footer's name fits its box", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const fits = await page.locator(".sh-footer__name").evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
  expect(fits).toBe(true);
});

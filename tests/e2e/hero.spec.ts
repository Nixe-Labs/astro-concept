import { test, expect, type Page } from "@playwright/test";

// Scene 2, the hero (spec §7.2), on its dev-only lab route.
const LAB = "/lab/hero/";

async function open(page: Page, query = "") {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const res = await page.goto(`${LAB}${query}`);
  test.skip(res?.status() === 404, "lab routes exist only under next dev");
  return errors;
}

test("the page's one h1, set line by line, and the two CTAs", async ({ page }) => {
  const errors = await open(page);
  const hero = page.locator("section#top");
  await expect(hero).toHaveAttribute("data-cue", "indigo");

  const h1 = page.locator("h1");
  await expect(h1).toHaveCount(1);
  await expect(hero.locator("h1")).toHaveCount(1);
  for (const words of ["The future of", "capturing", "moments"]) await expect(h1).toContainText(words);
  await expect(h1).toHaveClass(/is-in/, { timeout: 10_000 });

  await expect(hero.getByRole("link", { name: /book your event/i })).toHaveAttribute("href", /#book$/);
  await expect(hero.getByRole("link", { name: /see how it works/i })).toHaveAttribute("href", "#floor");
  await expect(hero.getByRole("link", { name: /on google/i })).toBeVisible();

  // every title line holds on one line (no word broken onto a second) and fits inside the hero's gutters
  const lines = await hero.locator(".hr-l").evaluateAll((els) =>
    els.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const rects = [...range.getClientRects()].filter((r) => r.width > 1);
      const r = range.getBoundingClientRect();
      return { text: el.textContent, rows: new Set(rects.map((x) => Math.round(x.top))).size, left: r.left, right: r.right };
    }),
  );
  expect(lines).toHaveLength(3);
  const width = page.viewportSize()!.width;
  for (const l of lines) {
    expect(l.rows, `"${l.text}" stays on one line`).toBe(1);
    expect(l.left, `"${l.text}" starts inside the gutter`).toBeGreaterThanOrEqual(8);
    expect(l.right, `"${l.text}" ends inside the gutter`).toBeLessThanOrEqual(width - 8);
  }

  await expect(hero.locator(".hr-sub")).toHaveCSS("opacity", "1", { timeout: 10_000 });

  // the corner cue keeps its whole line on phones too, on screen and clear of the badge
  await expect(hero.locator(".hr-scroll__more")).toBeVisible();
  await expect(hero.locator(".hr-scroll")).toBeInViewport({ ratio: 1 });
  const cue = (await hero.locator(".hr-scroll").boundingBox())!;
  const badge = (await hero.locator(".hr-proof .ui-google").boundingBox())!;
  expect(cue.y >= badge.y + badge.height || cue.x >= badge.x + badge.width, "the scroll cue clears the badge").toBe(true);
  expect(errors).toEqual([]);
});

test("portrait: each shot is lifted until its faces clear the words; landscape keeps its framing", async ({ page }) => {
  const errors = await open(page, "?tier=full");
  const vp = page.viewportSize()!;
  const media = page.locator("#top .hr-media");
  if (vp.width >= vp.height) {
    await expect(media).toHaveCSS("transform", "none");
    expect(errors).toEqual([]);
    return;
  }
  await expect(page.locator("#top .hr-video--p")).toHaveClass(/is-playing/, { timeout: 10_000 });
  // follow the loop as it plays (WebKit skips frame callbacks on some paused seeks): on every sample, the shot's
  // lowest face row (of 1080; 0 = already high, so not lifted) lands above the label
  const rows: Record<string, number> = { 1: 510, 2: 605, 3: 545, 4: 0, 5: 0, 6: 540 };
  const seen = new Set<string>();
  const until = Date.now() + 25_000;
  while (seen.size < 6 && Date.now() < until) {
    const g = await page.evaluate(() => {
      const v = document.querySelector("#top .hr-video--p video")!.getBoundingClientRect();
      return { shot: document.querySelector<HTMLElement>("#top .hr-media")!.dataset.shot ?? "1", top: v.top, w: v.width, h: v.height,
        label: document.querySelector("#top .hr-label")!.getBoundingClientRect().top };
    });
    const s = Math.max(g.w / 608, g.h / 1080); // object-fit: cover
    const row = rows[g.shot];
    if (row) expect(g.top + (g.h - 1080 * s) / 2 + row * s, `shot ${g.shot}'s faces clear the label`).toBeLessThanOrEqual(g.label);
    else expect(g.top, `shot ${g.shot} stays where it is`).toBe(0);
    seen.add(g.shot);
    await page.waitForTimeout(150);
  }
  expect([...seen].sort(), "the loop went through every shot").toEqual(["1", "2", "3", "4", "5", "6"]);
  expect(errors).toEqual([]);
});

test("calm: the words are there before any script runs", async ({ page }) => {
  await page.route(/\/_next\/static\/chunks\/.+\.js/, (r) => r.abort());
  await open(page, "?tier=calm");
  const hero = page.locator("section#top");
  await expect(hero.locator("h1 .ui-rack__inner").last()).toHaveCSS("opacity", "1");
  await expect(hero.locator(".hr-sub")).toHaveCSS("opacity", "1");
  await expect(hero.locator(".hr-ctas")).toHaveCSS("opacity", "1");
});

test("full tier: WebGL light over the footage, only the clip on screen loads, the REC timecode runs", async ({ page }) => {
  const errors = await open(page, "?tier=full");
  const hero = page.locator("section#top");
  await expect(hero.locator("canvas")).toHaveCount(1, { timeout: 8000 });

  // portrait screens get heroPortrait, landscape screens heroSquare; the other one never fetches its video
  const vp = page.viewportSize()!;
  const [shown, hidden] = vp.height > vp.width ? [".hr-video--p", ".hr-video--l"] : [".hr-video--l", ".hr-video--p"];
  await expect(hero.locator(`${shown} .ui-video__poster`)).toBeVisible();
  await expect(hero.locator(`${hidden} .ui-video__poster`)).toBeHidden();
  await page.waitForTimeout(1200);
  await expect(hero.locator(`${hidden} video`)).not.toHaveAttribute("src", /.+/);

  const tc = hero.locator(".hr-rec__tc");
  const t0 = await tc.textContent();
  expect(t0).toMatch(/^\d\d:\d\d:\d\d:\d\d$/);
  await expect.poll(() => tc.textContent(), { timeout: 6000 }).not.toBe(t0);
  expect(errors).toEqual([]);
});

test("light tier: CSS beams instead of a canvas", async ({ page }) => {
  const errors = await open(page, "?tier=light");
  const hero = page.locator("section#top");
  await expect(hero.locator(".hr-beams")).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(hero.locator("canvas")).toHaveCount(0);

  // tap-to-play holds its corner under REC (clear of the header, even with the portrait shot lifted) and plays
  await expect(hero.locator(".hr-sub")).toHaveCSS("opacity", "1", { timeout: 10_000 });
  const play = hero.locator(".ui-video__play").filter({ visible: true });
  if (test.info().project.use.hasTouch) await play.tap({ timeout: 5000 });
  else await play.click({ timeout: 5000 });
  await expect(hero.locator(".ui-video.is-playing")).toHaveCount(1, { timeout: 10_000 });
  expect(errors).toEqual([]);
});

test("a browser that refuses autoplay still gets the poster", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      return Promise.reject(new DOMException("blocked", "NotAllowedError"));
    };
  });
  const errors = await open(page, "?tier=full");
  const poster = page.locator("#top .ui-video__poster").filter({ visible: true });
  await expect(poster).toHaveCount(1);
  await expect.poll(() => poster.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("calm: the finished state at once, nothing running", async ({ page }) => {
  const errors = await open(page, "?tier=calm");
  const hero = page.locator("section#top");
  await expect(page.locator("h1")).toHaveClass(/is-in/, { timeout: 6000 });
  await expect(hero.locator(".hr-sub")).toHaveCSS("opacity", "1", { timeout: 6000 });
  await expect(hero.locator("canvas")).toHaveCount(0);
  const tc = hero.locator(".hr-rec__tc");
  const t0 = await tc.textContent();
  await page.waitForTimeout(700);
  await expect(tc).toHaveText(t0!);
  expect(errors).toEqual([]);
});

test("a tap or click aims the follow-spot there", async ({ page }) => {
  const errors = await open(page, "?tier=light");
  const hero = page.locator("section#top");
  await expect(hero.locator(".hr-sub")).toHaveCSS("opacity", "1", { timeout: 10_000 });
  const box = (await hero.boundingBox())!;
  const at = { x: box.x + box.width * 0.2, y: box.y + box.height * 0.22 };
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
  const centre = () =>
    hero.locator(".hr-spot").evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
  await expect.poll(async () => Math.hypot((await centre()).x - at.x, (await centre()).y - at.y), { timeout: 4000 })
    .toBeLessThan(box.width * 0.06);
  expect(errors).toEqual([]);
});

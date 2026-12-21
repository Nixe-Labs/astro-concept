import { test, expect, type Page } from "@playwright/test";
import { site } from "../../src/lib/content";
import { photos, reels } from "../../src/lib/media";

const LAB = "/lab/reels/";
const IDS = Object.keys(reels);
// `next dev` broadcasts any file's compile error to every open page; other scenes are mid-edit on the same server
const devNoise = /Module not found|status of 500/;

async function open(page: Page, query = "") {
  const res = await page.goto(LAB + query);
  // the static export has no lab routes; under `next dev` (E2E_BASE) a missing lab is a real failure
  test.skip(res?.status() === 404 && !process.env.E2E_BASE, "lab routes exist only under next dev");
  const section = page.locator("#reels");
  await section.locator(".fs__reel").scrollIntoViewIfNeeded();
  // the film feeds in from the right once (calm: it's simply there); measure it only once it has settled
  await expect
    .poll(() => section.locator(".fs__gate").evaluate((el) => getComputedStyle(el).translate), { timeout: 15_000 })
    .toMatch(/^(0px|none)$/);
  return section;
}

const playing = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLVideoElement>("#reels video")].filter((v) => !v.paused).length);

test("ten reels on the film, in manifest order, each a labelled button", async ({ page }) => {
  const section = await open(page);
  const frames = section.locator(".fs-frame");
  await expect(frames).toHaveCount(10);
  for (const [i, id] of IDS.entries()) {
    await expect(frames.nth(i).locator(".ui-video__poster")).toHaveAttribute("src", new RegExp(`/${id}\\.webp$`));
    await expect(frames.nth(i).getByRole("button")).toHaveAccessibleName(`Watch reel ${i + 1} of 10: ${reels[id as keyof typeof reels].alt}`);
  }
  await expect(section).toHaveAttribute("data-cue", "neon");
  await expect(section.getByRole("heading", { level: 2 })).toHaveText(/on the\s*night/i);
});

test("the counter shows the frames on screen, from 01 at the head of the roll to 10 at its tail", async ({ page }) => {
  const section = await open(page);
  const count = section.locator(".fs__count");
  // phones: the one frame in the gate; desktop: the run of frames fully in view
  await expect(count).toHaveText(/^01(–\d\d)? \/ 10$/);
  await section.locator(".fs__reel").evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
  await expect(count).toHaveText(/(^|–)10 \/ 10$/);
});

test("a frame opens the lightbox; next shows reel 2; Escape closes and focus returns to the frame", async ({ page }) => {
  const section = await open(page);
  const first = section.getByRole("button", { name: /^Watch reel 1 of 10/ });
  await first.click();

  const dialog = page.getByRole("dialog", { name: "Reel viewer" });
  // the dialog's name stays put; the polite counter is the one thing announced per reel
  const count = dialog.locator(".fs-lb__count");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  await expect(dialog.locator("video")).toHaveAttribute("src", new RegExp(`/${IDS[0]}\\.mp4$`));
  await expect(count).toHaveAttribute("aria-live", "polite");
  await expect(count.locator("b")).toHaveText("01 / 10");
  await expect(page.locator("html")).toHaveClass(/is-locked/);

  await page.keyboard.press("ArrowRight");
  await expect(count.locator("b")).toHaveText("02 / 10");
  await expect(dialog.locator("video")).toHaveAttribute("src", new RegExp(`/${IDS[1]}\\.mp4$`));
  await expect(dialog).toHaveAttribute("aria-label", "Reel viewer");

  await dialog.getByRole("button", { name: "Next" }).click();
  await expect(count.locator("b")).toHaveText("03 / 10");
  await dialog.getByRole("button", { name: "Previous" }).click();
  await expect(count.locator("b")).toHaveText("02 / 10");

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(first).toBeFocused();
  await expect(page.locator("html")).not.toHaveClass(/is-locked/);
});

test("the lightbox keeps focus inside, plays with sound and can be muted", async ({ page }) => {
  const section = await open(page);
  await section.getByRole("button", { name: /^Watch reel 4 of 10/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
  }
  const video = dialog.locator("video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
  const mute = dialog.getByRole("button", { name: "Mute" });
  const was = await video.evaluate((v: HTMLVideoElement) => v.muted);
  await expect(mute).toHaveAttribute("aria-pressed", String(was));
  await mute.click();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(!was);
  await expect(mute).toHaveAttribute("aria-pressed", String(!was));
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toHaveCount(0);
});

test("Follow links to their Instagram profile", async ({ page }) => {
  const section = await open(page);
  const link = section.getByRole("link", { name: new RegExp(`follow ${site.instagramHandle}`, "i") });
  await expect(link).toHaveAttribute("href", site.instagram);
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44); // a full tap target
});

test("desktop: dragging the film moves it and does not open a reel", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones scroll the film natively");
  const section = await open(page);
  const strip = section.locator(".fs__reel");
  const film = strip.locator(".fs__film");
  // keep the film's largest lean (the skew loop writes --skew on it)
  await film.evaluate((el) => {
    const w = window as unknown as { maxSkew: number };
    w.maxSkew = 0;
    const read = () => (w.maxSkew = Math.max(w.maxSkew, Math.abs(parseFloat(el.style.getPropertyValue("--skew")) || 0)));
    new MutationObserver(read).observe(el, { attributes: true, attributeFilter: ["style"] });
  });
  const box = (await strip.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.7, y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + box.width * 0.7 - i * 45, y);
  await page.mouse.up();
  await expect.poll(() => strip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(400);
  await page.waitForTimeout(400);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // the film leaned while it moved, stands upright again, and then the skew loop sleeps (no layout reads)
  expect(await page.evaluate(() => (window as unknown as { maxSkew: number }).maxSkew)).toBeGreaterThan(0.5);
  // the lean eases out per frame, so a loaded headless browser (~15 fps) takes a few seconds
  await expect.poll(() => film.evaluate((el) => el.style.getPropertyValue("--skew")), { timeout: 10_000 }).toBe("0deg");
  const reads = await strip.evaluate(async (el) => {
    const own = Object.getOwnPropertyDescriptor(Element.prototype, "scrollLeft")!;
    let n = 0;
    Object.defineProperty(el, "scrollLeft", {
      configurable: true,
      get() { n++; return own.get!.call(this); },
      set(v) { own.set!.call(this, v); },
    });
    await new Promise((r) => setTimeout(r, 1000));
    delete (el as { scrollLeft?: number }).scrollLeft;
    return n;
  });
  expect(reads).toBe(0);
});

test("desktop: a sideways trackpad swipe moves the film, even with a little vertical drift", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones scroll the film natively");
  const section = await open(page, "?tier=full"); // Lenis runs on fine pointers
  const strip = section.locator(".fs__reel");
  const box = (await strip.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const y0 = await page.evaluate(() => scrollY);
  for (let i = 0; i < 12; i++) {
    await page.mouse.wheel(40, 4); // a real swipe is rarely perfectly level
    await page.waitForTimeout(16);
  }
  await expect.poll(() => strip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(300);
  await page.waitForTimeout(600); // let any smooth page scroll play out
  expect(Math.abs((await page.evaluate(() => scrollY)) - y0)).toBeLessThanOrEqual(1);
});

test("full tier: frames in view play muted, never more than three at once", async ({ page }) => {
  await open(page, "?tier=full");
  await expect.poll(() => playing(page), { timeout: 15_000 }).toBeGreaterThan(0);
  expect(await playing(page)).toBeLessThanOrEqual(3);
  const unmuted = await page.evaluate(() => [...document.querySelectorAll<HTMLVideoElement>("#reels video")].filter((v) => !v.paused && !v.muted).length);
  expect(unmuted).toBe(0);
  // the strip pauses behind an open lightbox
  await page.locator("#reels").getByRole("button", { name: /^Watch reel 1 of 10/ }).click();
  await expect.poll(() => playing(page)).toBe(0);
});

test("the shared lightbox also shows a gallery's photos (lab stand-in for the occasion pages)", async ({ page }) => {
  await open(page);
  const opener = page.locator("#lab-gallery");
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Gallery" });
  await expect(dialog.getByRole("img", { name: photos.scanpan2.alt })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Mute" })).toHaveCount(0);
  await page.keyboard.press("ArrowRight");
  await expect(dialog.getByRole("img", { name: photos.scanpan3.alt })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(dialog.locator("video")).toHaveAttribute("src", /\/corpScanpan\.mp4$/);
  await page.keyboard.press("ArrowRight");
  await expect(dialog.locator(".fs-lb__count b")).toHaveText("01 / 03"); // wraps round
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("calm: nothing plays on its own", async ({ page }) => {
  await open(page, "?tier=calm");
  await page.waitForTimeout(1500);
  expect(await playing(page)).toBe(0);
});

test("scrolling the scene and using the lightbox logs no errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && !devNoise.test(m.text()) && errors.push(m.text()));
  page.on("pageerror", (e) => !devNoise.test(e.message) && errors.push(e.message));
  const section = await open(page);
  await section.locator(".fs__reel").evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
  await page.waitForTimeout(400);
  await section.getByRole("button", { name: /^Watch reel 10 of 10/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.evaluate(() => window.scrollBy({ top: 900, behavior: "instant" }));
  await page.waitForTimeout(400);
  expect(errors).toEqual([]);
});

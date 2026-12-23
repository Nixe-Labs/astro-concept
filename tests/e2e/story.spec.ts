import { test, expect, type Page } from "@playwright/test";

// The robot story: every scene, closer together; one beat speaks at a time, in step with the camera.

const STEP = 0.6; // screens between beats (Story.tsx)

/** Scrolls so the top of the stage sits `screens` screens above the viewport's top (wheel where Lenis glides). */
async function intoStory(page: Page, screens: number) {
  const { delta, smooth } = await page.evaluate((k) => ({
    delta: document.querySelector(".st")!.getBoundingClientRect().top + innerHeight * k,
    smooth: document.documentElement.classList.contains("lenis"),
  }), screens);
  if (!smooth) return page.evaluate((d) => window.scrollBy(0, d), delta);
  await page.mouse.move(640, 360);
  await page.mouse.wheel(0, delta);
}

test("the robot story takes under five screens", async ({ page }) => {
  await page.goto("/?tier=light&intro=0"); // the camera and words run on every tier; skip the 3D (software-rendered here)
  expect(await page.locator(".st").evaluate((el) => el.getBoundingClientRect().height / innerHeight)).toBeLessThanOrEqual(4.8);
});

test("one beat speaks at a time, in step with the scroll", async ({ page }) => {
  await page.goto("/?tier=light&intro=0"); // the camera and words run on every tier; skip the 3D (software-rendered here)
  const speaking = page.locator(".st-beat.is-in");
  const at = async (beat: number, words: string) =>
    expect(async () => {
      await intoStory(page, beat * STEP);
      await expect(speaking).toHaveCount(1, { timeout: 2500 });
      await expect(speaking.getByRole("heading")).toHaveAccessibleName(words, { timeout: 500 });
    }).toPass({ timeout: 15_000 });
  await at(2, "It snaps.");
  await at(1, "It roams.");
});

test("the hero's words step aside for the first beat, and the rain's headline waits for the floor", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const rainTitle = page.locator(".st-rain__t");
  await expect(async () => {
    await intoStory(page, 1 * STEP);
    await expect(page.locator("#top")).toHaveCSS("opacity", "0", { timeout: 2500 }); // the whole hero steps aside
  }).toPass({ timeout: 15_000 });
  await expect(async () => {
    await intoStory(page, 4 * STEP); // "Prints in hand."
    await expect(page.locator(".st-beat.is-in").getByRole("heading")).toHaveAccessibleName("Prints in hand.", { timeout: 2500 });
    await expect(rainTitle).not.toHaveClass(/is-in/, { timeout: 500 });
    await expect(page.locator(".st-rain__head .t-label")).toHaveCSS("opacity", "0", { timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  await expect(async () => {
    await intoStory(page, 5 * STEP); // the floor
    await expect(rainTitle).toHaveClass(/is-in/, { timeout: 2500 });
  }).toPass({ timeout: 15_000 });
});

test("on a laptop screen the hero's Google rating stays clickable over the first beat's box", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/?tier=light&intro=0");
  await page.locator("#top").getByRole("link", { name: /Google/ }).click({ trial: true, timeout: 5000 });
});

test("scrolling back up, the hero's words fade back in together", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const seen = () => page.evaluate(() => {
    const eff = (el: Element | null) => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
    return [eff(document.querySelector(".st-hero__title")), eff(document.querySelector(".st-hero__foot"))];
  });
  // let the hero's own entrance finish first (the rating line fades in last, 0.6 s late)
  await expect(page.locator("#top .st-hero__foot")).toHaveCSS("opacity", "1");
  await expect(async () => {
    await intoStory(page, 1 * STEP);
    expect(Math.max(...(await seen()))).toBeLessThan(0.05);
  }).toPass({ timeout: 15_000 });
  // record every frame while scrolling back to the top
  await page.evaluate(() => {
    const eff = (el: Element | null) => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
    const out: [number, number, number][] = ((window as unknown as { __back: unknown }).__back = []) as [number, number, number][];
    const t0 = performance.now();
    const step = (t: number) => {
      out.push([t - t0, eff(document.querySelector(".st-hero__title")), eff(document.querySelector(".st-hero__foot"))]);
      if (t - t0 < 2500) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  await intoStory(page, 0);
  await page.waitForTimeout(2700);
  const back = await page.evaluate(() => (window as unknown as { __back: [number, number, number][] }).__back);
  const start = back.findIndex(([, a, b]) => Math.max(a, b) > 0.05);
  expect(start, "the words came back").toBeGreaterThan(-1);
  expect(back[start][1], "the title fades in rather than snapping").toBeLessThan(0.9);
  for (const [t, title, foot] of back.slice(start).filter(([t]) => t - back[start][0] < 400))
    expect(Math.abs(title - foot), `title ${title.toFixed(2)} vs rating ${foot.toFixed(2)} at ${t.toFixed(0)} ms`).toBeLessThan(0.2);
});

test("jumping past the story doesn't fire the camera flash over another section", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const out: number[] = ((window as unknown as { __flash: number[] }).__flash = []);
    const el = document.querySelector(".sh-flash")!;
    const t0 = performance.now();
    const step = (t: number) => { out.push(+getComputedStyle(el).opacity); if (t - t0 < 1500) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    window.scrollTo({ top: document.getElementById("moments")!.getBoundingClientRect().top + scrollY, behavior: "instant" });
  });
  await page.waitForTimeout(1700);
  expect(Math.max(...(await page.evaluate(() => (window as unknown as { __flash: number[] }).__flash)))).toBeLessThan(0.05);
});

test("scrolling through 'It snaps.' still fires the camera flash", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await expect(async () => {
    await intoStory(page, 1 * STEP);
    await expect(page.locator(".st-beat.is-in").getByRole("heading")).toHaveAccessibleName("It roams.", { timeout: 2500 });
  }).toPass({ timeout: 15_000 });
  await page.evaluate(() => {
    const out: number[] = ((window as unknown as { __flash: number[] }).__flash = []);
    const el = document.querySelector(".sh-flash")!;
    const t0 = performance.now();
    const step = (t: number) => { out.push(+getComputedStyle(el).opacity); if (t - t0 < 4000) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  for (let i = 0; i < 12; i++) {
    await intoStory(page, (1 + (i + 1) * 0.12) * STEP); // to beat 2.44, a little at a time
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(800);
  expect(Math.max(...(await page.evaluate(() => (window as unknown as { __flash: number[] }).__flash)))).toBeGreaterThan(0.3);
});

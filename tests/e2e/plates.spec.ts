import { test, expect } from "@playwright/test";

// Below the bright studio the page alternates nixe-style night and paper sections, each night one meeting the paper
// below on a curved seam that glows Astro blue; section labels are numbered.

const ORDER = [".rb", "#occasions", "#moments", "#steps", "#included", "#reviews", "#book"];

test("below the studio, sections alternate night and paper", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const themes = await page.evaluate((sels) => sels.map((s) => document.querySelector(s)?.getAttribute("data-theme")), ORDER);
  expect(themes).toEqual(["dark", "light", "dark", "light", "dark", "light", "dark"]);
});

test("each night section meets the paper below on a glowing seam", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  for (const sel of [".rb", "#moments", "#included"]) {
    const glow = await page.locator(sel).evaluate((el) => el.classList.contains("pl-seam") && getComputedStyle(el, "::after").backgroundImage);
    expect(glow, sel).toMatch(/rgba?\(0, 102, 255/);
  }
});

test("section labels are numbered", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  await expect(page.locator("#occasions .ui-num")).toHaveText(/^01 \/ Occasions/);
  await expect(page.locator("#book .ui-num").first()).toHaveText(/^06 \/ /);
});

test("the header takes light ink over a night section", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  // the page scrolls to the top as it comes up, so scroll until it stays there
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, document.getElementById("moments")!.getBoundingClientRect().top + scrollY + 40));
    await expect(page.locator("html")).toHaveAttribute("data-nav", "dark", { timeout: 1500 });
  }).toPass({ timeout: 15_000 });
});

test("Included's label sits clear of its section's top edge", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const gap = await page.evaluate(() => document.querySelector("#included .ui-num")!.getBoundingClientRect().top - document.getElementById("included")!.getBoundingClientRect().top);
  expect(gap).toBeGreaterThan(40);
});

test("plates show + marks at the label row and, on wide screens, faint column guides", async ({ page, isMobile }) => {
  await page.goto("/?tier=light&intro=0");
  const marks = await page.locator("#occasions .ui-num").evaluate((el) => [getComputedStyle(el, "::before").content, getComputedStyle(el, "::after").content]);
  expect(marks.every((c) => c !== "none")).toBe(true);
  if (!isMobile) expect(await page.locator("#occasions").evaluate((el) => getComputedStyle(el).backgroundImage)).toContain("linear-gradient");
});

test("the Weddings page keeps its plain labels: no home numbering out of order", async ({ page }) => {
  await page.goto("/weddings/?tier=light&intro=0");
  await expect(page.locator(".ui-num__n")).toHaveCount(0);
});

test("section labels read at 4.5:1 or better, on night and on paper", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  const low = await page.evaluate(() => {
    const rgb = (c: string) => c.match(/[\d.]+/g)!.map(Number);
    const lum = (c: number[]) => c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
      .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    return [...document.querySelectorAll<HTMLElement>(".ui-num, .ui-num__brand")].map((el) => {
      const bg = rgb(getComputedStyle(el.closest("[data-theme]")!).backgroundColor);
      const [r, g, b, a = 1] = rgb(getComputedStyle(el).color);
      const [hi, lo] = [lum([r, g, b].map((v, i) => v * a + bg[i] * (1 - a))), lum(bg)].sort((x, y) => y - x);
      return { label: el.textContent, ratio: +((hi + 0.05) / (lo + 0.05)).toFixed(2) };
    }).filter((x) => x.ratio < 4.5);
  });
  expect(low).toEqual([]);
});

test("over a night section's seam, where it bows into the paper, the header keeps its light ink", async ({ page }) => {
  await page.goto("/?tier=light&intro=0");
  // the ribbon's bottom edge 10px above the header's middle: under the middle, the seam's bulge is still night
  await expect(async () => {
    await page.evaluate(() => {
      const mid = document.querySelector<HTMLElement>(".sh-header")!.offsetHeight / 2;
      window.scrollTo({ top: document.querySelector(".rb")!.getBoundingClientRect().bottom + scrollY - (mid - 10), behavior: "instant" });
    });
    await expect(page.locator("html")).toHaveAttribute("data-nav", "dark", { timeout: 1500 });
  }).toPass({ timeout: 15_000 });
});

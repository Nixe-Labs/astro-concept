import { test, expect, type Page } from "@playwright/test";

// Scene 10, "Book: get on the list" (spec §7.10): the enquiry form as an event ticket, on its dev-only lab route.
const LAB = "/lab/book/";
// `next dev` broadcasts any file's compile error to every open page, and other scenes are mid-edit on the same server:
// ignore those messages and 500s on /_next/ modules, but a 500 on any of the page's own requests still fails
const devNoise = (text: string, url = "") =>
  /Module not found|Failed to compile/.test(text) || (/status of 500/.test(text) && url.includes("/_next/"));

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (e) => !devNoise(e.message) && errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !devNoise(m.text(), m.location().url) && errors.push(m.text()));
});

test.afterEach(() => {
  expect(errors, "no console errors").toEqual([]);
});

async function open(page: Page, query = "") {
  const res = await page.goto(LAB + query);
  // the static export has no lab routes; under `next dev` (E2E_BASE) a missing lab is a real failure
  test.skip(res?.status() === 404 && !process.env.E2E_BASE, "lab routes exist only under next dev");
  await page.locator("#book").scrollIntoViewIfNeeded();
  // the ticket enables Send once hydrated; typing before that would be reset by hydration
  await expect(send(page)).toBeEnabled();
}

const send = (page: Page) => page.getByRole("button", { name: "Send enquiry" });
const confirmation = (page: Page) => page.getByRole("heading", { name: /on the list/ });
const localDate = (page: Page, plusDays: number) =>
  page.evaluate((n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    const p = (x: number) => String(x).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }, plusDays);

async function fillValid(page: Page) {
  await page.getByLabel("First name").fill("Sam");
  await page.getByLabel("Last name").fill("Carter");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Phone").fill("0400 000 000");
  await page.getByLabel("Event date").fill(await localDate(page, 1));
  await page.getByRole("radio", { name: "Wedding" }).check();
}

test("sending it empty flags first name, focuses it, and confirms nothing", async ({ page }) => {
  await open(page);
  await send(page).click();
  const first = page.getByLabel("First name");
  await expect(first).toBeFocused();
  await expect(first).toHaveAttribute("aria-invalid", "true");
  await expect(first).toHaveAccessibleDescription("Add your first name");
  await expect(page.getByText("Add your first name")).toBeVisible();
  await expect(confirmation(page)).toHaveCount(0);
});

test("a valid ticket confirms by name, says nothing was sent, and makes no request", async ({ page, baseURL }) => {
  await open(page);
  const requests: { method: string; url: string }[] = [];
  page.on("request", (r) => requests.push({ method: r.method(), url: r.url() }));
  await fillValid(page);
  await send(page).click();
  await expect(page.getByRole("heading", { name: "You're on the list, Sam.", exact: true })).toBeVisible();
  await expect(page.getByText("This is a concept preview, so nothing was sent.")).toBeVisible();
  await page.waitForTimeout(1800); // the stub tears and falls; anything the submit sent would be on the wire by now
  const host = new URL(baseURL!).host;
  expect(requests.filter((r) => r.method !== "GET")).toEqual([]);
  expect(requests.filter((r) => /^https?:/.test(r.url) && new URL(r.url).host !== host)).toEqual([]);
});

test("what a visitor types before the page has hydrated is kept", async ({ page }) => {
  // hold the scripts back so the first field is typed into before React takes over the form
  await page.route(/\/_next\/static\/chunks\//, async (r) => {
    await new Promise((done) => setTimeout(done, 1500));
    await r.continue();
  });
  await page.goto(LAB, { waitUntil: "domcontentloaded" });
  await page.getByLabel("First name").fill("Sam");
  await expect(send(page)).toBeEnabled({ timeout: 30_000 });
  await page.getByLabel("Last name").fill("Carter");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Phone").fill("0400 000 000");
  await page.getByLabel("Event date").fill(await localDate(page, 1));
  await page.getByRole("radio", { name: "Wedding" }).check();
  await expect(page.getByLabel("First name")).toHaveValue("Sam");
  await send(page).click();
  await expect(page.getByRole("heading", { name: "You're on the list, Sam.", exact: true })).toBeVisible();
});

test("?type=wedding arrives with the Wedding chip selected", async ({ page }) => {
  await open(page, "?type=wedding");
  await expect(page.getByRole("radio", { name: "Wedding" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Corporate" })).not.toBeChecked();
});

test("a same-page link to ?type=corporate switches the chip without a reload", async ({ page }) => {
  await open(page, "?type=wedding");
  await page.evaluate(() => ((window as unknown as { same: number }).same = 1));
  await page.getByRole("link", { name: "lab: ?type=corporate#book" }).click();
  await expect(page.getByRole("radio", { name: "Corporate" })).toBeChecked();
  expect(await page.evaluate(() => (window as unknown as { same?: number }).same)).toBe(1);
});

test("double-clicking send fires one flash and confirms once", async ({ page }) => {
  await open(page);
  // count the flash's peaks (the white layer's inline opacity reaching ~1)
  await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>(".sh-flash")!;
    const w = window as unknown as { peaks: number };
    let high = false;
    w.peaks = 0;
    new MutationObserver(() => {
      const o = parseFloat(el.style.opacity || "0");
      if (o > 0.9 && !high) (high = true), w.peaks++;
      else if (o < 0.5) high = false;
    }).observe(el, { attributes: true, attributeFilter: ["style"] });
  });
  await fillValid(page);
  await send(page).dblclick();
  await expect(confirmation(page)).toHaveCount(1);
  await page.waitForTimeout(800);
  await expect(confirmation(page)).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Send another enquiry" })).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { peaks: number }).peaks)).toBe(1);
});

test("after a first try, fields re-check as you leave them and clear once fixed", async ({ page }) => {
  await open(page);
  await send(page).click();
  const email = page.getByLabel("Email");
  await email.fill("sam@");
  await email.blur();
  await expect(email).toHaveAccessibleDescription("That email doesn't look right");
  // announced as it's found, not only when the field is visited again
  await expect(page.locator(".tk-form [aria-live=polite]")).toHaveText("That email doesn't look right");
  await email.fill("sam@example.com");
  await expect(email).toHaveAttribute("aria-invalid", "false");
});

test("the stub mirrors the date and type as they are chosen", async ({ page }) => {
  await open(page);
  const stub = page.locator(".tk-stub");
  await expect(stub).toContainText("ADMIT ONE · ASTRO PHOTOBOT");
  await page.getByLabel("Event date").fill("2027-03-13");
  await expect(stub).toContainText("SAT 13 MAR 2027");
  await page.getByRole("radio", { name: "Birthday" }).check();
  await expect(stub).toContainText("Birthday");
});

test("fields carry the right keyboards, autofill and date floor", async ({ page }) => {
  await open(page);
  await expect(page.getByLabel("First name")).toHaveAttribute("autocomplete", "given-name");
  await expect(page.getByLabel("Last name")).toHaveAttribute("autocomplete", "family-name");
  await expect(page.getByLabel("Email")).toHaveAttribute("type", "email");
  await expect(page.getByLabel("Email")).toHaveAttribute("autocomplete", "email");
  await expect(page.getByLabel("Phone")).toHaveAttribute("type", "tel");
  await expect(page.getByLabel("Phone")).toHaveAttribute("autocomplete", "tel");
  await expect(page.getByLabel("Event date")).toHaveAttribute("type", "date");
  await expect(page.getByLabel("Event date")).toHaveAttribute("min", await localDate(page, 0));
  await expect(page.getByLabel("Message")).toHaveAttribute("placeholder", "Tell us about your event...");
});

test("Send another enquiry brings back a fresh ticket with its stub", async ({ page }) => {
  await open(page);
  await fillValid(page);
  await send(page).click();
  await page.getByRole("button", { name: "Send another enquiry" }).click();
  await expect(confirmation(page)).toHaveCount(0);
  await expect(page.getByLabel("First name")).toHaveValue("");
  await expect(page.getByLabel("First name")).toBeFocused();
  await expect(page.locator(".tk-stub")).toHaveCSS("opacity", "1");
});

test("phone to laptop widths: every chip label fits its chip, and the reach-out list clears the ticket", async ({ page }) => {
  await open(page);
  for (const width of [320, 393, 900, 1024, 1180, 1280, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    const bad = await page.evaluate(() => {
      const t = document.querySelector(".tk-ticket")!.getBoundingClientRect();
      const chips = [...document.querySelectorAll(".tk-chip")].filter((c) => {
        const f = c.querySelector<HTMLElement>(".tk-chip__face")!, a = c.getBoundingClientRect(), b = f.getBoundingClientRect();
        return f.scrollWidth > f.clientWidth || b.left < a.left - 0.5 || b.right > a.right + 0.5; // clipped, or spilling
      });
      const reach = [...document.querySelectorAll(".tk-reach__item")].filter((el) => {
        const r = document.createRange();
        r.selectNodeContents(el);
        const b = r.getBoundingClientRect();
        return b.right > t.left && b.left < t.right && b.bottom > t.top && b.top < t.bottom;
      });
      return [...chips, ...reach].map((el) => el.textContent);
    });
    expect(bad, `at ${width}px`).toEqual([]);
  }
});

test("on a short phone screen the tear plays in view, then the title comes back and the slot closes", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 548 }); // an SE-sized Safari, toolbars showing
  await open(page);
  await fillValid(page);
  await send(page).click();
  await expect(confirmation(page)).toBeVisible();
  const perf = await page.evaluate(() => document.querySelector(".tk-body")!.getBoundingClientRect().bottom / innerHeight);
  expect(perf, "the perforation, where the stub tears, lands in the top 70%").toBeLessThanOrEqual(0.71);
  const ticket = page.locator(".tk-ticket");
  await expect(ticket).toHaveAttribute("data-torn", "");
  await expect.poll(() => confirmation(page).evaluate((h) => h.getBoundingClientRect().top)).toBeGreaterThanOrEqual(94);
  await expect.poll(async () => {
    const [t, b] = await Promise.all([ticket.boundingBox(), page.locator(".tk-body").boundingBox()]);
    return Math.round(t!.height - b!.height);
  }).toBe(0);
});

test("calm: the confirmation fades in and the stub never tears", async ({ page }) => {
  await open(page, "?tier=calm");
  await fillValid(page);
  await send(page).click();
  await expect(confirmation(page)).toBeVisible();
  const stub = page.locator(".tk-stub");
  await expect(stub).toHaveCSS("opacity", "0");
  expect(await stub.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
});

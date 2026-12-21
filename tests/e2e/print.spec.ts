import { test, expect, type Page } from "@playwright/test";

// Scene 5, "The print" (spec §7.5), on its dev-only lab route.
const sheetOf = (page: Page) => page.locator(".pr-sheet");

/** Bring the printer into view and wait for the print that plays by itself on first view. */
async function firstPrint(page: Page) {
  await page.locator(".pr-obj--print").scrollIntoViewIfNeeded();
  await expect(sheetOf(page)).toHaveAttribute("data-state", "printed", { timeout: 20_000 });
}

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const res = await page.goto("/lab/print/");
  test.skip(res?.status() === 404, "lab routes exist only under next dev");
});

test.afterEach(() => {
  expect(errors, "no console errors").toEqual([]);
});

test("typing names updates the welcome screen and the print strip", async ({ page }) => {
  await page.getByLabel("Names or event").fill("Leon & Sara");
  await expect(page.locator(".pr-screen__names")).toHaveText("Leon & Sara");
  await expect(sheetOf(page).locator(".pr-strip__names")).toHaveText("Leon & Sara");
  // the callouts are headings named by their feature, not "01Professional Quality"
  await expect(page.getByRole("heading", { name: "Professional Quality", exact: true })).toBeAttached();
});

test("the phone arrives as you scroll, before any print exists", async ({ page }) => {
  await page.locator(".pr-obj--phone").scrollIntoViewIfNeeded();
  await expect(page.locator(".pr-phone")).toHaveClass(/is-in/, { timeout: 2_000 });
  await expect(sheetOf(page)).not.toHaveAttribute("data-state", "printed");
});

test("phones: parked at the welcome screen, nothing claims to print and Touch to start captures", async ({ page, isMobile }) => {
  test.skip(!isMobile, "desktop shows the printer beside the screen");
  await page.locator(".pr-screen__frame").evaluate((el) => el.scrollIntoView({ block: "center" }));
  const screen = page.locator(".pr-screen");
  await expect(screen).toHaveAttribute("data-mode", "count", { timeout: 5_000 }); // the automatic capture
  await expect(screen).toHaveAttribute("data-mode", "idle", { timeout: 8_000 });
  // the print waits for the printer to come on screen: it is not "printing" and the button still works
  await expect(sheetOf(page)).toHaveAttribute("data-state", "blank");
  await expect(page.locator(".pr-status")).not.toHaveText(/Printing/);
  await expect(page.locator(".pr-screen__start")).toBeEnabled();
  await page.locator(".pr-screen__start").tap();
  await expect(screen).toHaveAttribute("data-mode", "count");
  // they asked for it, so the print comes to them and runs
  await expect(sheetOf(page)).toHaveAttribute("data-state", "printed", { timeout: 15_000 });
});

test("the Corporate style puts a YOUR LOGO box on the sheet", async ({ page }) => {
  await firstPrint(page);
  await page.getByRole("button", { name: "Corporate", exact: true }).click();
  await expect(page.getByRole("button", { name: "Corporate", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(sheetOf(page)).toHaveAttribute("data-preset", "corporate");
  await expect(sheetOf(page).getByText("Your logo")).toBeVisible();
});

test("Print again re-runs the passes and lands printed within 8 s", async ({ page }) => {
  await firstPrint(page);
  await page.getByLabel("Names or event").fill("Leon & Sara");
  await expect(sheetOf(page)).toHaveAttribute("data-stale", "true");
  await expect(page.locator(".pr-status")).toHaveText(/out of date/i);
  await page.getByRole("button", { name: "Print again" }).click();
  await expect(sheetOf(page)).toHaveAttribute("data-state", "printing");
  await expect(sheetOf(page)).toHaveAttribute("data-state", "printed", { timeout: 8_000 });
  await expect(sheetOf(page)).not.toHaveAttribute("data-stale", "true");
  await expect(page.locator(".pr-status")).toHaveText("Printed: Leon & Sara · 08.08.26");
});

test("Accept flies the photo into the phone", async ({ page }) => {
  await firstPrint(page);
  await page.locator(".pr-obj--phone").scrollIntoViewIfNeeded();
  const accept = page.getByRole("button", { name: "Accept" });
  await expect(accept).toBeVisible({ timeout: 10_000 });
  await expect(page.locator(".pr-phone__new img")).toHaveCount(0);
  await accept.click();
  await expect(page.locator(".pr-phone__new img").first()).toBeVisible();
  await expect(page.locator(".pr-phone img").first()).toBeVisible();
  await expect(page.locator(".pr-phone__toast")).toContainText("Saved");
  // the toast leaves the live region again, so the next save is announced
  await expect(page.locator(".pr-phone__toast")).not.toContainText("Saved", { timeout: 5_000 });
});

test("calm tier shows the finished print and the saved photo, no passes", async ({ page }) => {
  await page.goto("/lab/print/?tier=calm");
  await page.locator(".pr-obj--print").scrollIntoViewIfNeeded();
  await expect(sheetOf(page)).toHaveAttribute("data-state", "printed");
  await page.locator(".pr-obj--phone").scrollIntoViewIfNeeded();
  await expect(page.locator(".pr-phone__new img").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Accept" })).toBeHidden();
  // nothing was saved by the visitor, so nothing announces "Saved"
  await expect(page.locator(".pr-phone__toast")).not.toContainText("Saved");
  // controls still work, instantly
  await page.getByRole("button", { name: "Gala", exact: true }).click();
  await expect(sheetOf(page)).toHaveAttribute("data-preset", "gala");
  await expect(sheetOf(page)).toHaveAttribute("data-state", "printed");
  // Touch to start answers too: the shots on the screen, then a fresh "Printed" line
  await page.locator(".pr-obj--screen").scrollIntoViewIfNeeded();
  await page.locator(".pr-screen__start").click();
  await expect(page.locator(".pr-screen")).toHaveAttribute("data-mode", "burst");
  await expect(page.locator(".pr-status")).toHaveText("Printed: Sam & Priya · 08.08.26");
  await expect(sheetOf(page)).toHaveAttribute("data-state", "printed");
});

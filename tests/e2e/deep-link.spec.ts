import { test, expect } from "@playwright/test";

// Review Focus: a link into the page lands where it points, with no opening in the way.

test("a link straight to the list skips the opening and lands on the ticket", async ({ page }) => {
  await page.goto("/#book");
  await expect(page.locator("html")).not.toHaveAttribute("data-intro", "1");
  await expect(page.locator(".in")).toBeHidden();
  await expect(page.locator("#book")).toBeInViewport();
});

test("?type=wedding#book: no opening, Wedding already chosen", async ({ page }) => {
  await page.goto("/?type=wedding#book");
  await expect(page.locator("html")).not.toHaveAttribute("data-intro", "1");
  await expect(page.getByRole("radio", { name: "Wedding" })).toBeChecked();
  await expect(page.locator("#book")).toBeInViewport();
});

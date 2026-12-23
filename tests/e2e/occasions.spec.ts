import { test, expect } from "@playwright/test";

// Occasions: a clean list; hovering a row darkens it and nothing ever plays over the names.

test("hovering an occasion plays nothing over the names", async ({ page, isMobile }) => {
  test.skip(!!isMobile, "hover is a mouse thing");
  await page.goto("/?tier=full&intro=0");
  await page.locator("#occasions").scrollIntoViewIfNeeded();
  const title = page.locator("#occasions .oc-row__t", { hasText: "Weddings" });
  await title.hover();
  await page.waitForTimeout(900);
  await expect(page.locator("#occasions video")).toHaveCount(0);
  const box = (await title.boundingBox())!;
  const atCentre = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest(".oc-row__t"), [box.x + box.width / 2, box.y + box.height / 2]);
  expect(atCentre, "the name is on top, uncovered").toBe(true);
});

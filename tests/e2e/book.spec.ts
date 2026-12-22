import { test, expect } from "@playwright/test";

// The enquiry form: checked before it "sends", and it never sends anything anywhere (a concept: no HubSpot).

test("an empty send points at the first missing field; a full one says you're on the list, and nothing leaves", async ({ page }) => {
  const posts: string[] = [];
  // a send would be a POST/PUT, or anything to HubSpot (their live form); Next's HEAD prefetches of its own pages aren't
  page.on("request", (r) => (!["GET", "HEAD"].includes(r.method()) || /hubspot|hsforms/i.test(r.url())) && posts.push(`${r.method()} ${r.url()}`));
  await page.goto("/?intro=0#book");
  const book = page.locator("#book");
  await book.getByRole("button", { name: "Send enquiry" }).click();
  await expect(book.getByLabel("First name")).toBeFocused();
  await expect(book.getByText("Add your first name")).toBeVisible();

  await book.getByLabel("First name").fill("Sam");
  await book.getByLabel("Last name").fill("Lee");
  await book.getByLabel("Email").fill("sam@example.com");
  await book.getByLabel("Phone").fill("0400 000 000");
  const d = new Date(Date.now() + 90 * 864e5);
  await book.getByLabel("Event date").fill(d.toISOString().slice(0, 10));
  await book.getByRole("radio", { name: "Wedding" }).check();
  await book.getByRole("button", { name: "Send enquiry" }).click();

  await expect(book.getByRole("heading", { name: /You're on the list, Sam\./ })).toBeFocused();
  await expect(book.getByText("This is a concept preview, so nothing was sent.")).toBeVisible();
  expect(posts).toEqual([]);

  await book.getByRole("button", { name: "Send another enquiry" }).click();
  await expect(book.getByLabel("First name")).toHaveValue("");
});

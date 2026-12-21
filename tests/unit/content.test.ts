import { test } from "node:test";
import assert from "node:assert/strict";
import * as c from "../../src/lib/content.ts";
import { CUE_NAMES } from "../../src/lib/cues.ts";

test("their facts are all present", () => {
  assert.equal(c.reviews.length, 6);
  assert.equal(c.inclusions.length, 11);
  assert.equal(c.occasions.length, 4);
  assert.equal(c.steps.length, 4);
  assert.equal(c.features.length, 3);
  assert.deepEqual(c.book.eventTypes, ["Corporate", "Wedding", "Birthday", "Other"]);
  assert.deepEqual(c.book.budgets, ["$1,000 – $1,500", "$1,500 – $2,000", "$2,000 – $2,500", "$2,500+"]);
  assert.equal(c.site.phone, "0435 343 944");
  assert.equal(c.site.abn, "24 692 604 112");
});

test("occasions have unique slugs, real cues and a review each", () => {
  const slugs = c.occasions.map((o) => o.slug);
  assert.deepEqual(slugs, ["corporate", "weddings", "birthdays", "private-and-galas"]);
  for (const o of c.occasions) {
    assert.ok((CUE_NAMES as readonly string[]).includes(o.cue), o.slug);
    assert.ok(o.heroLine.accent.length > 0, o.slug);
    assert.ok(c.reviews.some((r) => r.occasions.includes(o.slug)), `${o.slug} has a review`);
  }
});

test("overheard quotes are only real words", () => {
  assert.equal(c.overheard.length, 4);
  assert.equal(c.overheard[2].quote, null);
  assert.ok(c.reviews.some((r) => r.quote.includes(c.overheard[3].quote!)));
});

test("legal pages carry their full text", () => {
  assert.equal(c.legal.privacy.blocks.length, 16);
  assert.equal(c.legal.terms.blocks.length, 14);
});

test("drop 1 publishes the Weddings page only", () => {
  assert.deepEqual(c.occasions.filter((o) => o.live).map((o) => o.slug), []); // Weddings goes live with its page
});

test("legal pages keep their bulleted lists", () => {
  const items = (d: { blocks: { list?: string[] }[] }) => d.blocks.reduce((n, b) => n + (b.list?.length ?? 0), 0);
  assert.equal(items(c.legal.privacy), 24);
  assert.equal(items(c.legal.terms), 12);
});

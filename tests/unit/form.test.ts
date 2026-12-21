import { test } from "node:test";
import assert from "node:assert/strict";
import { validateEnquiry, typeFromQuery, type EnquiryValues } from "../../src/lib/form.ts";

const ok: EnquiryValues = {
  firstName: "Sam", lastName: "Perera", email: "sam@example.com", phone: "0435 343 944",
  date: "2027-03-14", eventType: "Wedding", budget: "", message: "",
};
const TODAY = "2026-12-20";

test("a complete enquiry has no errors", () => {
  assert.deepEqual(validateEnquiry(ok, TODAY), {});
});

test("whitespace-only required fields are errors", () => {
  const e = validateEnquiry({ ...ok, firstName: "   ", lastName: "\t", email: " ", phone: "  " }, TODAY);
  assert.ok(e.firstName && e.lastName && e.email && e.phone);
});

test("bad email and phone are errors; AU formats pass", () => {
  assert.ok(validateEnquiry({ ...ok, email: "sam@" }, TODAY).email);
  assert.ok(validateEnquiry({ ...ok, email: "sam example.com" }, TODAY).email);
  assert.ok(validateEnquiry({ ...ok, phone: "12ab" }, TODAY).phone);
  assert.ok(validateEnquiry({ ...ok, phone: "1234" }, TODAY).phone);
  for (const phone of ["0435 343 944", "+61 435 343 944", "(03) 9123 4567", "0435343944"]) {
    assert.equal(validateEnquiry({ ...ok, phone }, TODAY).phone, undefined, phone);
  }
});

test("event date is required and cannot be in the past", () => {
  assert.ok(validateEnquiry({ ...ok, date: "" }, TODAY).date);
  assert.ok(validateEnquiry({ ...ok, date: "2026-12-19" }, TODAY).date);
  assert.equal(validateEnquiry({ ...ok, date: TODAY }, TODAY).date, undefined);
});

test("event type is required; budget is optional but must be one of theirs", () => {
  assert.ok(validateEnquiry({ ...ok, eventType: "" }, TODAY).eventType);
  assert.equal(validateEnquiry({ ...ok, budget: "$2,500+" }, TODAY).budget, undefined);
  assert.ok(validateEnquiry({ ...ok, budget: "$9" }, TODAY).budget);
});

test("typeFromQuery maps occasion words to their event types", () => {
  const table: [string | null, string | null][] = [
    ["wedding", "Wedding"], ["weddings", "Wedding"], ["corporate", "Corporate"], ["birthday", "Birthday"],
    ["birthdays", "Birthday"], ["gala", "Other"], ["galas", "Other"], ["private-and-galas", "Other"],
    ["WEDDING", "Wedding"], ["picnic", null], ["", null], [null, null],
  ];
  for (const [q, want] of table) assert.equal(typeFromQuery(q), want, String(q));
});

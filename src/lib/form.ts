// Enquiry form rules (the ticket in scene 10). Pure: no DOM, no network.
export type EventType = "Corporate" | "Wedding" | "Birthday" | "Other";

export const EVENT_TYPES: readonly EventType[] = ["Corporate", "Wedding", "Birthday", "Other"];
export const BUDGETS = ["$1,000 – $1,500", "$1,500 – $2,000", "$2,000 – $2,500", "$2,500+"] as const;

export interface EnquiryValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  date: string; // YYYY-MM-DD
  eventType: EventType | "";
  budget: string;
  message: string;
}

export type EnquiryErrors = Partial<Record<keyof EnquiryValues, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS = /^[+\d\s()-]+$/;

/** `today` is the visitor's local date as YYYY-MM-DD (string compare is safe for that format). */
export function validateEnquiry(v: EnquiryValues, today: string): EnquiryErrors {
  const e: EnquiryErrors = {};
  if (!v.firstName.trim()) e.firstName = "Add your first name";
  if (!v.lastName.trim()) e.lastName = "Add your last name";
  if (!EMAIL.test(v.email.trim())) e.email = v.email.trim() ? "That email doesn't look right" : "Add your email";
  const digits = v.phone.replace(/\D/g, "");
  if (!v.phone.trim()) e.phone = "Add a number we can call";
  else if (!PHONE_CHARS.test(v.phone) || digits.length < 8 || digits.length > 15) e.phone = "That number doesn't look right";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date)) e.date = "Pick your event date";
  else if (v.date < today) e.date = "That date has already passed";
  if (!EVENT_TYPES.includes(v.eventType as EventType)) e.eventType = "Choose the type of event";
  if (v.budget && !(BUDGETS as readonly string[]).includes(v.budget)) e.budget = "Choose one of the ranges";
  return e;
}

const QUERY_TYPES: Record<string, EventType> = {
  wedding: "Wedding", weddings: "Wedding",
  corporate: "Corporate",
  birthday: "Birthday", birthdays: "Birthday",
  gala: "Other", galas: "Other", "private-and-galas": "Other",
};

/** `?type=` on the booking link (occasion pages link to `/?type=wedding#book`). */
export function typeFromQuery(q: string | null): EventType | null {
  return (q && QUERY_TYPES[q.toLowerCase()]) || null;
}

/** Local date as YYYY-MM-DD. */
export function localToday(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

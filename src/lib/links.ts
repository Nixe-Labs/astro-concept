import type { Occasion } from "./content.ts";

/** A same-page anchor on home ("#book"), or home's anchor from any other page ("/#book"). */
export const homeAnchor = (id: string, pathname: string) => (pathname === "/" ? `#${id}` : `/#${id}`);

/** Booking with the event type preselected. */
export const bookHref = (slug: string) => `/?type=${slug}#book`;

/** An occasion's page once it is published; booking with its type until then. */
export const occasionHref = (o: Occasion) => (o.live ? `/${o.slug}/` : bookHref(o.slug));

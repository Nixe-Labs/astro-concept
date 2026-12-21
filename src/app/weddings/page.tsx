import type { Metadata } from "next";
import OccasionPage from "@/components/occasion/OccasionPage";
import { occasions, site } from "@/lib/content";

const o = occasions.find((x) => x.slug === "weddings")!;

export const metadata: Metadata = {
  title: o.title,
  description: o.copy,
  // a page's openGraph replaces the layout's whole object, so it restates the shared fields
  openGraph: {
    type: "website", siteName: site.name, locale: "en_AU", title: `${o.title} · ${site.name}`, description: o.copy,
    images: [{ url: "og/weddings.jpg", width: 1200, height: 630, alt: "Astro Photobot at a wedding — every table, every dance, every laugh" }],
  },
};

export default function Weddings() {
  return <OccasionPage slug="weddings" />;
}

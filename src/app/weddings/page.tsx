import type { Metadata } from "next";
import OccasionPage from "@/components/occasion/OccasionPage";
import { occasions } from "@/lib/content";

const o = occasions.find((x) => x.slug === "weddings")!;

export const metadata: Metadata = { title: o.title, description: o.copy };

export default function Weddings() {
  return <OccasionPage slug="weddings" />;
}

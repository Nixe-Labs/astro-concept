import type { Metadata } from "next";
import LegalDoc from "@/components/doc/LegalDoc";
import { legal } from "@/lib/content";

export const metadata: Metadata = { title: legal.privacy.title };

export default function Privacy() {
  return <LegalDoc doc={legal.privacy} />;
}

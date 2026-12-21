import type { Metadata } from "next";
import LegalDoc from "@/components/doc/LegalDoc";
import { legal } from "@/lib/content";

export const metadata: Metadata = { title: legal.terms.title };

export default function Terms() {
  return <LegalDoc doc={legal.terms} />;
}

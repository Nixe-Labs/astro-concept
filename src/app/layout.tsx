import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Astro Photobot — Roaming Robot Photo Booths, Melbourne",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <body>{children}</body>
    </html>
  );
}

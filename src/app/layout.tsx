import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import "@/styles/shell.css";
import "@/styles/ui.css";
import Header from "@/components/shell/Header";
import Footer from "@/components/shell/Footer";
import PageShell from "@/components/shell/PageShell";
import FlashLayer from "@/components/shell/FlashLayer";
import Cursor from "@/components/shell/Cursor";
import SmoothScroll from "@/components/shell/SmoothScroll";
import TierProbe from "@/components/shell/TierProbe";
import BookPill from "@/components/shell/BookPill";
import Xray from "@/components/shell/Xray";
import { site } from "@/lib/content";
import { INTRO_KEY, shouldPlayIntro } from "@/lib/session";

const mono = Geist_Mono({ subsets: ["latin"], variable: "--f-mono", display: "swap" });
// variable width too: headlines stretch as they arrive and while the page scrolls fast
const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--f-mona", display: "swap" });
// the drafted headlines' outlines (ui.css): Mona Sans at the two weights headlines use, cut static with each glyph's
// overlapping contours merged; the variable font keeps them, and a stroke draws them (an "e"'s bar crossing its bowl).
// shortcut: cut from the Mona Sans next/font fetched on 2026-12-22; if Google updates it, re-run
// scripts/draft-outline-fonts.py
const outline = localFont({
  src: [{ path: "./fonts/draft-outline-300.woff2", weight: "300" }, { path: "./fonts/draft-outline-800.woff2", weight: "800" }],
  variable: "--f-outline", display: "swap", adjustFontFallback: false,
});

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE}${BASE}/`),
  title: { default: "Astro Photobot — Roaming Robot Photo Booths, Melbourne", template: "%s · Astro Photobot" },
  description:
    "Astro Photobot is a roaming robot photo booth that finds the fun, captures the candid, and delivers memories instantly. Serving Melbourne, Australia.",
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_AU",
    images: [{ url: "og/home.jpg", width: 1200, height: 630, alt: "Astro Photobot — the future of capturing moments" }],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: `${BASE}/favicon.svg` },
};

export const viewport: Viewport = {
  themeColor: "#f2f0eb",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Before first paint: the tier CSS can rely on (calm is certain; full/light are confirmed by <TierProbe/>),
// the engine (WebKit fallbacks), the pointer type, and whether the home intro plays (the same shouldPlayIntro the
// unit tests cover, inlined, so the hero never flashes before the countdown covers it).
const headScript = `(function(){var d=document.documentElement;try{var q=new URLSearchParams(location.search).get('tier');var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;var c=navigator.connection;var tier=(q==='full'||q==='light'||q==='calm')?q:rm?'calm':(c&&c.saveData)?'light':'full';d.dataset.tier=tier;var ua=navigator.userAgent;d.dataset.engine=((/AppleWebKit/.test(ua)&&!/Chrome|Chromium|Edg|OPR/.test(ua))||/CriOS|FxiOS|EdgiOS/.test(ua))?'webkit':'other';d.dataset.pointer=matchMedia('(hover: hover) and (pointer: fine)').matches?'fine':'coarse';var played=false;try{played=sessionStorage.getItem(${JSON.stringify(INTRO_KEY)})==='1'}catch(e){}var p=location.pathname.slice(${JSON.stringify(BASE)}.length)||'/';d.dataset.intro=(${shouldPlayIntro.toString()})({pathname:p,hash:location.hash,search:location.search,played:played,tier:tier})?'1':'0';d.classList.add('js');}catch(e){}})();`;

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: site.name,
  description: "Roaming robot photo booth for weddings, corporate events, birthdays and galas.",
  email: site.email,
  telephone: "+61435343944",
  areaServed: "Melbourne, Australia",
  sameAs: [site.instagram, site.facebook, site.tiktok],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-AU"
      className={`${mono.variable} ${mona.variable} ${outline.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      <body>
        <a className="sh-skip" href="#main">Skip to content</a>
        <Header />
        {/* the X-ray switch floats, but comes next after the header in the tab order */}
        <Xray />
        <PageShell>{children}</PageShell>
        <Footer />
        <BookPill />
        <FlashLayer />
        <Cursor />
        <SmoothScroll />
        <TierProbe />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}

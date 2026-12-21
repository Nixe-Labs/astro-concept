import "@/styles/op.css";
import type { CSSProperties } from "react";
import PrintScene from "@/components/home/PrintScene";
import ReviewStack from "@/components/home/ReviewStack";
import { occasions, type OccasionSlug } from "@/lib/content";
import { occasionPages } from "@/lib/occasion-pages";
import OccasionHero from "./OccasionHero";
import NightMoments from "./NightMoments";
import Gallery from "./Gallery";
import Included from "./Included";
import BookingBand from "./BookingBand";
import NextOccasion from "./NextOccasion";

/** One occasion's night (spec §8): hero, the night, the print, the contact sheet, the word, the deal, the booking. */
export default function OccasionPage({ slug }: { slug: OccasionSlug }) {
  const o = occasions.find((x) => x.slug === slug)!;
  const d = occasionPages[slug]!;
  return (
    <div className="op" style={{ "--op-accent": d.feel.accent } as CSSProperties}>
      <OccasionHero o={o} label={d.label} media={d.hero.media} feel={d.feel} />
      <NightMoments moments={d.moments} />
      <PrintScene preset={d.preset} id={`${d.preset}-print`} label="CUE · THE PRINT" noun={d.preset} />
      <Gallery items={d.gallery} roll={`${o.title} · roll ${o.n}`} />
      <ReviewStack reviews={d.reviews} id={`${d.preset}-reviews`} title={d.reviewsTitle} label="CUE · After party" />
      <Included />
      <BookingBand o={o} />
      <NextOccasion slug={slug} />
    </div>
  );
}

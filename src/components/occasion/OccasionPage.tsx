import "@/styles/op.css";
import Reviews from "@/components/home/Reviews";
import { occasions, type OccasionSlug } from "@/lib/content";
import { occasionPages } from "@/lib/occasion-pages";
import OccasionHero from "./OccasionHero";
import NightMoments from "./NightMoments";
import Gallery from "./Gallery";
import Included from "./Included";
import BookingBand from "./BookingBand";
import NextOccasion from "./NextOccasion";

/** One occasion's night: the hero on the dark stage, then the bone rooms (the night, the frames, the word, the deal), then booking. */
export default function OccasionPage({ slug }: { slug: OccasionSlug }) {
  const o = occasions.find((x) => x.slug === slug)!;
  const d = occasionPages[slug]!;
  return (
    <div className="op">
      <OccasionHero o={o} label={d.label} media={d.hero.media} />
      <NightMoments moments={d.moments} />
      <Gallery items={d.gallery} />
      <Reviews reviews={d.reviews} id={`${d.preset}-reviews`} title={d.reviewsTitle} />
      <Included />
      <NextOccasion slug={slug} />
      <BookingBand o={o} />
    </div>
  );
}

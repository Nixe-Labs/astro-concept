// The occasion pages (spec §8): one template, filled per occasion. Drop 2 adds Corporate, Birthdays and
// Private & Galas as data only. Every line restates their facts in content.ts (spec §2, no new claims).
import { features, inclusions, reviews, steps, type OccasionSlug, type Review } from "./content.ts";
import { clips, printSets, reels, reviewPhotos, type ImageAsset, type VideoAsset } from "./media.ts";
import type { Cue } from "./cues.ts";

export interface OccasionPageData {
  slug: OccasionSlug;
  /** the hero's mono label */
  label: string;
  hero: { media: VideoAsset };
  /** "The night, as it unfolds": 4–5 beats of that kind of event */
  moments: { title: string; line: string; media: VideoAsset | ImageAsset }[];
  /** PrintScene's style */
  preset: "wedding" | "corporate" | "birthday" | "gala";
  /** the contact sheet, in frame order; the fifth frame is circled in grease pencil (a middle column at every width): here, the keeper of the burst */
  gallery: (VideoAsset | ImageAsset)[];
  reviews: Review[];
  reviewsTitle: string;
  /** the hero's lighting cue and the page's accent (serif words, dots, the glow) */
  feel: { cue: Cue; accent: string };
}

const reviewsFor = (slug: OccasionSlug) => reviews.filter((r) => r.occasions.includes(slug));
const sentence = (s: string) => `${s}.`;

export const occasionPages: Partial<Record<OccasionSlug, OccasionPageData>> = {
  weddings: {
    slug: "weddings",
    label: "CUE · WEDDINGS",
    hero: { media: clips.wedSam2 },
    moments: [
      { title: "Doors open", line: "A personalised welcome screen greets your guests.", media: clips.mWelcomeNames },
      // the weddings copy ("…reaches every table… without your guests leaving their seats"), as spec §8 restates it
      { title: "At the tables", line: "Astro comes to every table, so your guests don't have to leave their seats.", media: clips.mFamily },
      { title: "On the floor", line: steps[2].copy, media: clips.mBrideGroom },
      { title: "Prints in hand", line: features[1].copy, media: clips.mPrintInHand },
      { title: "After the night", line: sentence(inclusions[8]), media: clips.mLaughing },
    ],
    preset: "wedding",
    // the robot's welcome screens spread out, so no two near-identical frames sit side by side (bar the burst)
    gallery: [
      reels.DXgmysiiEqW,
      reviewPhotos[0],
      reviewPhotos[3],
      ...printSets.wedding,
      clips.wedSam2,
      reels["DT-k6HJk4fd"],
      clips.mWelcomeNames,
      reels["DVc9cujgE-t"],
      reviewPhotos[4],
    ],
    reviews: reviewsFor("weddings"),
    reviewsTitle: "What couples and guests say",
    feel: { cue: "wedding", accent: "#E9CFA0" },
  },
};

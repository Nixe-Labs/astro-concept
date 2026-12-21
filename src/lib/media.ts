// Typed manifest of everything scripts/encode-media.sh writes to public/media.
// Paths start with /media/; pass them through asset() (srcSets through srcSetOf in ./img.ts).

export interface VideoAsset { src: string; poster: string; w: number; h: number; duration: number; alt: string; captioned: boolean }
export interface ImageAsset { src: string; srcSet: string; w: number; h: number; alt: string }
export type ReelId = 'DXgmysiiEqW'|'DT-k6HJk4fd'|'DVc9cujgE-t'|'DURtEG_k_k-'|'DVCokIBk5tB'|'DaZMskIoeP6'|'DYymkzxIMfi'|'DT4kEYkAM4r'|'DaEjstaIEmd'|'DTWrMlnkzii'
export type ClipKey = 'heroSquare'|'heroPortrait'|'ohAwesome'|'ohBetter'|'ohSpeechless'|'wedSam2'|'corpScanpan'|'galaExpo'
  |'mWelcomeNames'|'mTouchStart'|'mPrintInHand'|'mPrintsPile'|'mBrideGroom'|'mDancers'|'mScreenSelfie'|'mFamily'|'mLaughing'|'mPartyNeon'

export function asset(path: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}

const video = (dir: "v" | "clips", name: string, w: number, h: number, duration: number, alt: string, captioned = false): VideoAsset =>
  ({ src: `/media/${dir}/${name}.mp4`, poster: `/media/p/${name}.webp`, w, h, duration, alt, captioned });
const clip = (name: ClipKey, duration: number, alt: string, captioned = false) => video("clips", name, 540, 960, duration, alt, captioned);
const reel = (id: ReelId, duration: number, alt: string) => video("v", id, 540, 960, duration, alt, true);
const image = (name: string, w: number, h: number, alt: string): ImageAsset =>
  ({ src: `/media/img/${name}.webp`, srcSet: `/media/img/${name}.webp ${w}w`, w, h, alt });
const photo = (n: number, h: number, alt: string): ImageAsset => ({
  src: `/media/img/scanpan${n}-1600.webp`,
  srcSet: `/media/img/scanpan${n}-800.webp 800w, /media/img/scanpan${n}-1600.webp 1600w`,
  w: 1600, h, alt,
});
const cells = (preset: string, alt: string) =>
  [1, 2, 3, 4].map((n) => image(`print-${preset}-${n}`, 480, 600, `${alt}, shot ${n} of 4`)) as [ImageAsset, ImageAsset, ImageAsset, ImageAsset];

// Their Instagram reels as posted (burned-in captions, sound kept for the lightbox). Order and alt text from their site.
export const reels: Record<ReelId, VideoAsset> = {
  DXgmysiiEqW: reel('DXgmysiiEqW', 12.21, "Astro at a wedding reception"),
  'DT-k6HJk4fd': reel('DT-k6HJk4fd', 12.9, "Astro at a Punjabi wedding"),
  'DVc9cujgE-t': reel('DVc9cujgE-t', 12.73, "Guests posing with Astro at a wedding"),
  'DURtEG_k_k-': reel('DURtEG_k_k-', 14.95, "Astro at a corporate event"),
  DVCokIBk5tB: reel('DVCokIBk5tB', 11.0, "Astro at a corporate function in Melbourne"),
  DaZMskIoeP6: reel('DaZMskIoeP6', 15.56, "Astro at the Bridal Expo at Fleur"),
  DYymkzxIMfi: reel('DYymkzxIMfi', 7.01, "Astro at an 18th birthday"),
  DT4kEYkAM4r: reel('DT4kEYkAM4r', 17.46, "Guests meeting Astro at a gala"),
  DaEjstaIEmd: reel('DaEjstaIEmd', 14.88, "Astro at a venue activation"),
  DTWrMlnkzii: reel('DTWrMlnkzii', 16.71, "Astro at a neon-lit venue"),
};

// Clean cuts (no burned-in text) unless captioned. The Overheard quotes keep the guest's burned caption,
// full width: cover 61–75% of the frame height for ohAwesome, 51–73% for ohBetter (text sits at 63–73% / 53–71%).
export const clips: Record<ClipKey, VideoAsset> = {
  heroSquare: video("clips", "heroSquare", 1080, 1080, 12.58, "Astro roaming events across Melbourne"),
  heroPortrait: video("clips", "heroPortrait", 608, 1080, 12.58, "Astro roaming events across Melbourne"),
  ohAwesome: clip("ohAwesome", 2.33, "A guest reacting to Astro in a neon-lit pool hall", true),
  ohBetter: clip("ohBetter", 2.25, "The same guest talking about Astro with a friend", true),
  ohSpeechless: clip("ohSpeechless", 2.13, "A guest frozen with her hands on her head"),
  wedSam2: clip("wedSam2", 12.73, "Astro at a wedding"),
  corpScanpan: clip("corpScanpan", 14.4, "Astro at the Scanpan 70th corporate event"),
  galaExpo: clip("galaExpo", 15.47, "Astro at the Bridal Expo"),
  mWelcomeNames: clip("mWelcomeNames", 2.63, "Astro's screen welcoming guests with the couple's names"),
  mTouchStart: clip("mTouchStart", 2.54, "Astro's touch-to-start screen in a neon arcade"),
  mPrintInHand: clip("mPrintInHand", 3.17, "Guests holding up their Astro prints"),
  mPrintsPile: clip("mPrintsPile", 3.25, "Astro prints from an 18th birthday"),
  mBrideGroom: clip("mBrideGroom", 3.0, "A bride and groom at their wedding reception"),
  mDancers: clip("mDancers", 2.5, "Mirror-ball dancers at the Scanpan 70th"),
  mScreenSelfie: clip("mScreenSelfie", 2.71, "Guests' photos appearing on Astro's screen"),
  mFamily: clip("mFamily", 3.04, "Families and children meeting Astro"),
  mLaughing: clip("mLaughing", 3.29, "Guests laughing over their Astro prints"),
  mPartyNeon: clip("mPartyNeon", 2.63, "Guests laughing near Astro in a neon-lit venue"),
};

// Professional photos from the Scanpan 70th (their only landscape media).
export const photos: Record<`scanpan${1|2|3|4|5|6|7|8|9|10|11}`, ImageAsset> = {
  scanpan1: photo(1, 1067, "Astro's screen glowing under neon beams at the Scanpan 70th"),
  scanpan2: photo(2, 1067, "Guests laughing at their photo on Astro's screen at the Scanpan 70th"),
  scanpan3: photo(3, 2400, "Astro lit by a purple spotlight at the Scanpan 70th"),
  scanpan4: photo(4, 1067, "Astro's welcome screen at the Scanpan 70th"),
  scanpan5: photo(5, 1067, "Guests in silver space suits meeting Astro at the Scanpan 70th"),
  scanpan6: photo(6, 2400, "Two guests in silver space suits behind Astro at the Scanpan 70th"),
  scanpan7: photo(7, 1067, "Guests in inflatable alien costumes laughing with Astro at the Scanpan 70th"),
  scanpan8: photo(8, 2400, "Guests in alien costumes posing for Astro at the Scanpan 70th"),
  scanpan9: photo(9, 2400, "Guests posing on Astro's screen at the Scanpan 70th"),
  scanpan10: photo(10, 2400, "A guest holding a Scanpan 70 print from Astro"),
  scanpan11: photo(11, 2400, "Astro beside a neon sign at the Scanpan 70th"),
};

// Four 4:5 cells of one group in a burst, for the print object. Corporate and birthday come from real Astro prints.
export const printSets: Record<'wedding'|'corporate'|'birthday'|'gala', [ImageAsset, ImageAsset, ImageAsset, ImageAsset]> = {
  wedding: cells("wedding", "Wedding guests in tuxedos and a fur wrap posing for Astro"),
  corporate: cells("corporate", "Guests posing at the Scanpan 70th, from a real Astro print"),
  birthday: cells("birthday", "Friends posing at an 18th birthday, from a real Astro print"),
  gala: cells("gala", "Guests posing for Astro at the Bridal Expo at Fleur"),
};

// One 4:5 still per review, in review order: Themiya, Effie, Shankar, Shelly Kar, Tanila, harrish.
export const reviewPhotos: ImageAsset[] = [
  image("review-1", 640, 800, "A bride and a friend laughing with their Astro prints under a white floral canopy"),
  image("review-2", 640, 800, "A guest smiling with her Astro print in a neon-lit pool hall"),
  image("review-3", 640, 800, "Guests in inflatable alien costumes laughing with Astro at the Scanpan 70th"),
  image("review-4", 640, 800, "Guests dancing at a wedding reception"),
  image("review-5", 640, 800, "Astro beside a wedding welcome sign and flowers"),
  image("review-6", 640, 800, "Astro beside a neon astronaut mural in a neon-lit venue"),
];

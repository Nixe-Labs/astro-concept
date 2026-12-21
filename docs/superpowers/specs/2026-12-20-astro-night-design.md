# Astro Photobot — "Lights Down" pitch redesign

Date: 2026-12-20 · Studio: Nixe · Status: for approval

## 1. Intent

A spec redesign of astrophotobot.com.au, built to **win Astro Photobot as a client**. The owner will get **a link on
their phone** (a DM or message). They should open it, recognise their own business (logo, footage, guests, reviews),
and feel it has been lifted into something nobody else in their market has. The benchmark is the jyxdi.com build: an
opening moment, objects that come alive, scenes that change mood as you scroll, and a buttery smooth feel throughout.

**What Astro is** (from their site): a roaming robot photo booth in Melbourne. It moves through the event, guests tap
its screen, it shoots with a professional camera and lighting, prints on the spot and lets guests AirDrop a digital
copy. Sold to weddings, corporate events, birthdays, and private events/galas. No public pricing ("quoted to your
event"), so **the site exists to produce enquiries**.

**Direction chosen: "Night-out cinematic".** The page is the event. Lights go down, spotlights sweep, a camera flash
reveals things, real guest reactions play. Less robot-as-character, more premium film. The robot is shown the way a
cinematographer would show it: lit, in the dark, at work.

## 2. Goals, non-goals, anti-goals

**Goals**
- **Phone first.** The first 10 seconds on a phone make the owner say "wow": the countdown and flash, then a hero that
  feels alive under their thumb. Desktop gets the extra cursor-driven layer on top.
- Every section tells part of one night, lit by its own lighting cue.
- Their value props (roaming, pro quality, instant prints + AirDrop, made for your event, everything handled) are
  *shown* through interactive objects instead of icon cards.
- Four occasion pages (Weddings, Corporate, Birthdays, Private & Galas), each with its own palette, motion feel and
  gallery, linked from home with a camera-iris page transition.
- Fast on phones despite heavy video (their current page loads ~27 autoplaying videos and a 21 MB hero).

**Non-goals**
- No real lead submission (the pitch must never post into their HubSpot), no CMS, no availability calendar, no pricing.
- No robot narrator or chatbot booking (that was the other direction).
- No new factual claims. All facts come from their current site; new copy only restates them per occasion.
- No notes layer inside the site: review notes for the owner (new copy, thin Birthdays/Galas footage) go in a separate
  cover note sent with the link.

**Anti-goals** (would make it a failure even if it works)
- An intro that feels like a loading screen: under ~2.5 s, skippable by any tap, scroll or key, once per session,
  skipped entirely when arriving on a deep link (`#book`, occasion pages).
- Scroll-jacking or janky pinned scenes on phones; anything that stutters on a mid-range phone.
- Cheesy sci-fi, or anything that looks like a template.
- Effects that bury the enquiry: "Book your event" is reachable in one tap from anywhere.
- Putting words in a real guest's mouth.

## 3. Constraints

- **Primary browsers: iOS Safari and Instagram's in-app browser on iPhone**, then Android Chrome, then desktop Chrome,
  Safari, Firefox, Edge. Muted inline video may not autoplay inside in-app browsers or in Low Power Mode, so posters
  must carry the intro and hero on their own. Use `svh`/`dvh` units; pinned scenes must survive toolbar resizing.
- **Performance tiers, chosen automatically**: full (WebGL light, autoplaying clips, animated grain) for capable
  devices; light (CSS beams, still grain, posters with tap-to-play) when the device is weak, Save-Data is on, WebGL is
  missing, or a quick frame-rate probe fails. Reduced motion gets the calm version: no countdown, fades instead of
  scrubs, no autoplay.
- Content: their public text, photos, videos, reviews and logo, downloaded from astrophotobot.com.au and re-encoded.
- Their media is thin for Birthdays (one reel) and Galas (two clips). Those pages borrow party and neon venue footage.
- Their reels carry burned-in Instagram captions. Cinematic moments use clean footage (montage shots, wedding sam 2,
  Scanpan 70th, bridal expo, or crops that cut the text off an edge). Reels appear as posted only in the film strip and
  galleries. No AI cleanup of their footage.
- Accessibility: full keyboard use, labelled form, alt text on all media (their own alt strings), AA contrast on text.
- Hosting: static, same pattern as jyxdi-concept (GitHub Pages under the Nixe-Labs org), `noindex` so it never
  competes with their real site, small "Concept by Nixe" credit in the footer. Creating the repo and publishing need
  the user's go-ahead first.

## 4. Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| **Next.js (App Router) static export + GSAP/ScrollTrigger + Lenis**, same as the jyxdi demo | Proven in the studio, shared components across 7 pages, React `ViewTransition` for page transitions and card-to-hero morphs, static hosting | **Chosen** (one sensible way) |
| Fork their Vite/React app | We only have the built bundle, not their source; a pitch shouldn't depend on their repo | Rejected |
| Hand-written multi-page HTML with cross-document view transitions | Simplest hosting, but 7 pages of duplicated markup and weaker shared-element morphs | Rejected |

## 5. Brand and visual system

- **Logo**: theirs, redrawn as SVG so it stays crisp and can blink (eyes close every 6–9 s; nothing more, since this
  direction is cinematic, not a mascot). Favicon and app icon from the same SVG.
- **Colour**: their identity, pushed deeper.
  - `night #07080B` page, `ink #0E1014` panels, `ice #D7E2EA` text (theirs), `electric #0066FF` and `cyan #00C8FF`
    (theirs), `flash #F5F8FF`.
  - Lighting cues: `indigo` wash, `violet #7A3CFF`, `magenta #FF2FB9` (the colours in their own venue photos),
    `amber #FFB46B` (house lights), `champagne #E9CFA0` (weddings), `gold #C9A45C` (galas).
- **Type** (all Google Fonts, self-hosted through `next/font`):
  - Display: **Archivo**, expanded width, 800–900, uppercase, for title cards.
  - Accent: **Instrument Serif** italic, for the emotional word in a headline ("*moments*", "*every laugh*").
  - Body/UI: **Geist**. Labels, timecodes, cues: **Geist Mono**.
  - Type scale set for a 390 px phone first, growing with `clamp()`.
- **Texture**: fine film grain (≈4% opacity; it also hides the softness of phone footage), soft vignette, a short
  anamorphic blue lens streak on flash moments, letterbox bars for "film" moments.
- **Framing rule for footage**: the hero fills the screen (the square montage holds up under grain). Every other clip
  sits in a tall frame lit like a screen in a dark room, with a soft blurred glow of itself behind it. Sharp everywhere.
- **Mono labels** act as the stage manager's notes: `CUE 03 — DANCE FLOOR`, a hero `● REC 00:00:12:05` timecode.

## 6. Motion system

- **Smooth scroll**: Lenis on fine pointers only; native scrolling on touch. Off under reduced motion.
- **Signature text entrance, "rack focus"**: lines rise out of a mask while going from 8px blur to sharp, like a focus
  pull. Used for every section title.
- **Camera flash**: white overlay in ~50 ms, out over ~700 ms on an expo curve, content slightly overexposed and
  settling. Used for the intro, cuts in Overheard, and the form submit. Never more often than that. On Android, a 10 ms
  haptic tick with the flash.
- **Lighting cues (mood)**: a fixed stage-light layer behind the content (beams + floor glow, CSS variables). Each
  section declares `data-cue`; as it crosses the middle of the screen the layer cross-fades to that cue (~1.2 s). Where
  the browser honours it, `theme-color` follows the cue so the phone's own browser bar changes colour with the scene.
- **Page transitions**: a camera-iris close and open (aperture blades) via React `ViewTransition`. Occasion rows morph
  into the occasion page hero (shared element). WebKit gets a plain cross-fade if the iris misbehaves there (jyxdi had
  Safari-only transition glitches). Shutter click if sound is on.
- **Touch layer** (phones): drag on the hero to move the follow-spot (it drifts on its own otherwise); scroll position
  relights the occasion rows; swipe tosses review prints and drags the film strip; tap prints and accepts the share.
- **Pointer layer** (desktop extras): cursor steers the follow-spot; a small ring cursor becomes a viewfinder over
  photos and videos, its four corner brackets locking on like autofocus with an "AF" mark; buttons are gently magnetic
  with a specular sweep on hover; hovering occasion rows relights the section.
- **Easing tokens**: `out-expo cubic-bezier(.16,1,.3,1)` for entrances, `in-out-quint` for scrubs. Durations tuned per
  palette: Weddings and Galas slower and softer, Corporate and Birthdays snappier.
- **Sound** (off by default, nav toggle, remembered; synthesised with WebAudio like jyxdi, no audio files): muffled
  party bass in the distance, shutter click on flashes, printer feed on the print scene, iris click on page change.

## 7. Home page, scene by scene

Each scene names its lighting cue. Copy in quotes is theirs.

0. **Ticker** — their "2026 dates filling fast — check availability" as a slim LED-style venue ticker with a pulsing dot.

1. **Opening moment: 3 · 2 · 1 · flash** — black, letterbox bars, one spotlight snaps on. A photo-booth countdown runs
   3, 2, 1 in big thin numerals with a ring filling around each (their robot shows a countdown on its screen). Flash and
   shutter. As the white decays, the hero is underneath, "developing" from overexposed to normal. About 2.2 s, once per
   session, skippable, skipped on deep links. It doubles as the loader for the hero poster.

2. **Hero** — cue *indigo wash*. Full-bleed loop re-cut from their hero montage (clean shots of guests reacting and
   Astro roaming), darkened and vignetted. Full tier: a WebGL layer adds volumetric spotlight beams that slowly sweep,
   haze and drifting dust motes. A follow-spot brightens the footage where it points: it drifts on its own, follows a
   finger dragged on the hero, and follows the cursor on desktop. Light tier: CSS beams. Headline "THE FUTURE OF
   CAPTURING *moments*" arrives with rack focus, and a beam glints across it now and then. "Meet Astro – a roaming robot
   that finds the fun, captures the candid and delivers memories instantly." CTAs "Book your event" and "See how it
   works". "5.0 on Google" badge. Corners: `● REC` timecode and "Scroll — the night's just starting".

3. **Not your typical photobooth: the corner vs the floor** — cue *house lights down to a single follow spot*.
   Pinned, scroll-scrubbed overhead plan of a venue drawn like a lighting designer's plot (thin glowing lines: round
   tables with guests as dots, bar, stage, dance floor), composed for a portrait phone screen first. In the corner, the
   "traditional booth", dim, with guests avoiding it: "Traditional photo booths sit in a corner, waiting." Scrolling
   moves the follow spot off the corner and onto Astro, which traces a glowing path table to table; at each stop a
   small flash pops and that table lights up. "Astro goes where the fun is – roaming your event, interacting with guests
   and capturing the moments a traditional booth would miss." No invented stats or counters.

4. **Overheard** — cue *violet/magenta party*. Real reactions, each set big in display type with the burned-in caption
   cropped or masked so the words never appear twice:
   1. "freaking awesome, like what the hell" (guest, from their montage)
   2. "so much better than a normal photo booth" (same guest)
   3. a wordless beat: a guest frozen, hands on head, no quote
   4. end card from a real review: "People are still talking about it." — Effie K., school cocktail party
   Desktop: pinned, letterboxed, flash cuts between beats. Phone: each beat fills the screen as you scroll and plays as
   it arrives, flash on arrival.

5. **The print** — cue *warm darkroom glow*. The main "object that comes alive", in three parts:
   1. **Welcome screen**: a small lit replica of Astro's touchscreen, their "ASTRO · TOUCH TO START" layout with the
      event's names above it, as the real one shows at weddings.
   2. **Print**: their real format, seen in their footage: a 4×6 portrait sheet with four shots in a 2×2 grid and a
      branded strip along the bottom (their Scanpan 70th print carries "SCANPAN 70" there). It feeds out of a printer
      slot and builds in real dye-sub passes: yellow, magenta, cyan, then a gloss sheen sweeps across (how photo-booth
      printers actually work, a detail the owner will recognise). The strip reads e.g. "Sam & Priya · 08.08.26".
   3. **Phone**: a phone slides in, a share sheet asks "Astro would like to share a photo", tap Accept and the photo
      flies into the phone. No Apple logos.
   Visitors type their own names or event and pick a style (Wedding / Corporate / Birthday / Gala); the welcome screen
   and print update and the print re-runs. Their three feature points ("Professional quality", "Instant prints +
   digital sharing", "Made for your event") are callouts with thin leader lines. On phones the three parts play in
   sequence as you scroll; the name field sits where the keyboard won't cover the print.

6. **Perfect for every occasion** — cue *changes per occasion*. Four big billing-style rows: 01 Corporate, 02
   Weddings, 03 Birthdays, 04 Private & Galas, each with their subtitle and copy. The row in focus (scroll on phones,
   hover on desktop) relights the whole section in that occasion's palette and plays its clip in a lit portrait frame.
   Tap opens the occasion page with the iris transition and the frame morphing into that page's hero. "Book now" stays
   on each row.

7. **What our guests say** — cue *warm amber lounge*. A stack of six prints on a dark table under a warm lamp. Each
   print has a photo from their events on the front and the review on the back. Tap or hover flips it; swipe or flick
   tosses it aside to reveal the next. Prev/next buttons and keyboard arrows do the same, and all review text is in the
   page for screen readers. "5.0 on Google" links to their listing.

8. **On the night** — cue *neon cyan*. Their ten Instagram reels, as posted, on a strip of 35 mm film with sprocket
   holes and edge print ("ASTRO 400 · 12A"). Swipe or drag with inertia, slight skew with speed. Frames in view play
   muted (tap-to-play on the light tier); tap opens a full-screen player with sound and swipe between reels. "Follow
   @astrophotobot".

9. **Everything is taken care of: the run sheet** — cue *cool work light*. A production run sheet clipped to a board
   under a lamp: "Before doors", "Doors open", "All night", "After" carrying their four steps (Book, Setup, Capture,
   Print & Share) and the eleven "Included in every booking" items. Ticks draw in like pen strokes as you scroll, and an
   "ALL TAKEN CARE OF" stamp thunks on at the end. "Pricing is quoted to your event — tell us the date, venue and run
   time." + "Get a quote". No clock times are invented.

10. **Book: get on the list** — cue *electric blue*. "READY TO MAKE YOUR EVENT UNFORGETTABLE?" The enquiry form is an
    event ticket. Their fields: first name, last name, email, phone, event date (native date input on phones, dressed as
    the ticket stub), event type (chips that glow in each occasion's colour), budget (their four ranges as chips),
    message. Inline, friendly validation; correct mobile keyboards (`email`, `tel`). Submit: flash and shutter, the stub
    tears off along the perforation and drops, and the ticket reads "You're on the list, {name}." with a small line
    underneath: "This is a concept preview, so nothing was sent." Occasion pages link here with the type preselected
    (`/?type=wedding#book`). Email, phone and "Serving Melbourne, Australia" beside it.

11. **Footer: lights up** — cue *house lights on*. As the page ends the light comes up, like the end of a party.
    "That's a wrap." Follow @astrophotobot with Instagram, Facebook, TikTok, nav, ABN 24 692 604 112, Privacy, Terms,
    and a small "Concept by Nixe".

Navigation: logo · Occasions (the four pages) · How it works · Reviews · sound toggle · "Book your event". The phone
menu is full screen, lit in the current cue. A small floating "Check your date" pill appears on phones after the hero
and hides near the form.

## 8. Occasion pages

Routes: `/weddings/`, `/corporate/`, `/birthdays/`, `/private-and-galas/`. One shared template; palette, motion feel
and content differ. Clips sit in lit portrait frames (framing rule, section 5); Corporate also has the Scanpan stills,
its only landscape media.

| Page | Palette and feel | Hero line (from their copy) | Media (clean footage first) | Reviews |
|---|---|---|---|---|
| Weddings | champagne, ivory, candlelight; warm fairy-light bokeh; slow, soft | "Every table, every dance, every *laugh*" | wedding sam 2 (names on the welcome screen), montage wedding shots, DXgmysiiEqW, DT-k6HJk4fd (Punjabi wedding), DVc9cujgE-t | Themiya, Shelly Kar (MC), Tanila (vendor) |
| Corporate | electric blue, steel, white; crisp grid, snappy | "Every photo becomes shareable *marketing*" | Scanpan 70th video + Scanpan photos 1–11, DURtEG_k_k-, DVCokIBk5tB, DaEjstaIEmd | Shankar Pillai |
| Birthdays | magenta, violet, cyan; more laser beams, light confetti; punchy | "Remembered long after the *night* ends" | DYymkzxIMfi (18th), montage party shots, DTWrMlnkzii, DaEjstaIEmd | Effie Kitas-vlahos, harrish |
| Private & Galas | black and gold, crystal glints; slow camera drift | "Sophistication, and the *authentic* moments" | bridal expo (Fleur), DT4kEYkAM4r (9.2–17.4 s), DaZMskIoeP6 | Tanila, harrish |

Each page:
1. Hero, morphed from the home row; palette lighting; "Book your [occasion]".
2. "The night" — 3–5 moments of that kind of event, each with footage and a line restating their facts (e.g. weddings:
   Astro comes to the tables so guests don't leave their seats).
3. "Made for your [occasion]" — the welcome screen + print + phone object from home, pre-styled for the occasion
   (Corporate shows a "your logo here" welcome screen and strip).
4. Gallery — their footage for that occasion as a contact sheet with a lightbox.
5. Reviews for that occasion.
6. "Included in every booking" (compact) and "Pricing is quoted to your event".
7. Booking band → `/?type=…#book`.
8. Next-occasion teaser, iris into it.

Privacy and Terms: plain, well-set document pages using their exact text.

## 9. Performance, media and testing

- Pipeline: download from their site, re-encode with ffmpeg. Hero loop 720p H.264 from clean montage shots, under
  ~3 MB. Reels 540×960, under ~1.5 MB each. Posters and photos as AVIF/WebP at 2 widths. Under ~60 MB of media total.
- Videos never autoplay off-screen: `preload="none"`, play when in view, pause when out, one hero video at a time.
- LCP is the hero poster (preloaded); the intro overlay never delays it. Fonts self-hosted.
- Targets: Lighthouse mobile performance ≥ 80, accessibility ≥ 95, no console errors, no layout shift from media,
  and scroll that holds ~60 fps on a mid-range phone in the light tier.
- Share preview: a cinematic OG image per page, since the owner first sees the link as a message preview.
- LocalBusiness JSON-LD with their real name, phone, email and area (no rating numbers), as a demonstration, under the
  site-wide `noindex`.
- Testing: Playwright in Chromium and WebKit (Safari's engine) at iPhone, Android and desktop sizes, with screenshots
  and frame captures of every scene and transition; reduced-motion and light-tier passes; keyboard pass. Before it is
  sent, the user checks it on a real iPhone, in Safari and from an Instagram DM.

## 10. Tech

- Next.js 16 App Router, `output: "export"`, React 19 (`ViewTransition`), TypeScript, Tailwind v4, plus per-area CSS
  files (the jyxdi pattern). GSAP 3 + ScrollTrigger, Lenis, OGL (hero light shader), @use-gesture (prints, film strip),
  zustand (sound, intro-played, tier).
- Lives in `nixe/external/astro-bot`. Deploy like jyxdi-concept (GitHub Pages, base path at build time) after the user
  approves creating the repo.

## 11. Delivery order

1. **Drop 1**: the whole home page at full polish, the Weddings page with the iris transition and row-to-hero morph,
   Privacy and Terms.
2. **Drop 2**: Corporate, Birthdays and Private & Galas on the same template.

## 12. Left to the builder

- Exact clip choices and cut points, which photos go on which review print, the montage shots used per page.
- Fine timing and easing values within the tokens above.
- Venue plot layout in scene 3.
- Copy for the occasion pages' "night" moments, inside the no-new-claims rule.
- The device-tier thresholds.

## 13. Decided by the user

- Audience: pitch to win Astro Photobot (form does not submit). The owner first sees it as a link on their phone.
- Direction: "Night-out cinematic".
- Carry all four jyxdi qualities: opening moment, objects that come alive, scenes that change mood, buttery smooth.
- Scope: home rebuilt plus four occasion pages; polish first, delivered in the order of section 11.
- Footage framing: hero full screen, every other clip in a lit portrait frame.

## 14. Calls made by Claude (open to change)

- Stack as section 10; typography as section 5 (moves away from Kanit, keeps their logo and colours).
- Sound off by default; logo blinks but does not track the cursor (cinematic, not mascot).
- The "3 · 2 · 1 · flash" opening; the welcome-screen/print/phone, run-sheet, ticket and print-stack objects.
- Overheard's four beats (section 7.4), including the wordless beat and the review end card.
- Clean footage for cinematic moments, reels as posted only in the film strip and galleries, no AI cleanup.
- Automatic light tier for weak devices; WebKit cross-fade fallback if the iris misbehaves.
- `noindex`, "Concept by Nixe" credit, form success line saying nothing was sent, owner notes in a separate cover note.
- Occasion routes and the galas page name `/private-and-galas/`.

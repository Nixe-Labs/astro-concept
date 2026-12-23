# Astro pitch: 3D redesign ("Astro on")

Date: 2026-12-21. Replaces the "lights down" night-out look and the flat UI pass that followed it.

## Why

The user rejected the previous design outright ("forget this design"). They want the wow and polish of
igloo.inc, landonorris.com and their own nixe.in: one real 3D object at the centre, an opening that plays like a
film, big confident type, almost no interface colour, clean flat controls.

## Decided with the user

- **3D centrepiece: Astro the robot**, live in WebGL, built from their photos (stylised, not a scan): white helmet
  head, black glass face, glowing ring eyes, ear lights, white body, the portrait touchscreen with its LED edge and
  the fill-light panel. It is the product, not a narrator (the earlier "robot as host" idea stays rejected).
- **Mood: black stage, bone pages.** Opening and hero on near-black under a spotlight; scrolling "brings the
  lights up" and the page turns warm bone (#F2F0EB) with black type; booking and footer go dark again.
- **Type: serif + grotesk.** Boska (Fontshare, sharp editorial serif) for headlines and quotes, Satoshi
  (Fontshare) for everything else. Geist Mono only for the opening's timecode/HUD. All free for commercial use.
- **Scope: new home with fewer, bigger scenes; Weddings restyled to match.**
- Kept from before: flat Astro blue (#0066FF) primary buttons in the Lando block style; no gradients or glows on
  controls (memory: astro-visual-direction).

## Home, in order

1. **Opening** (once per session, skippable, as today's `shouldPlayIntro`): black, letterbox bars, HUD
   (name, Melbourne, running timecode, Skip). The 3D scene starts dark: the eyes flicker on, blink; a softbox light
   sweeps across the helmet; the camera pulls back while a spotlight lands on the floor; a camera flash; the bars
   open and the hero UI rises. One continuous shot, ~5 s.
2. **Hero** `#top`: robot right of centre (centred, smaller, on phones), its screen playing guest footage. Head and
   eyes follow the cursor; it blinks; a tap on it fires the flash. Serif headline "The future of capturing
   moments.", the sub line, Book + How it works, Google 5.0.
3. **Story** `#how`: the canvas stays put (sticky) while four beats scroll past; the camera moves round the
   robot and its screen changes with each beat: roams (notTypical copy), snaps (features[0], with a flash),
   made for your event (features[2], welcome screen clip), prints in hand (features[1]). It ends with a print
   that grows until its white border becomes the bone page.
4. **Occasions** `#occasions` (bone): four huge serif rows; hover plays that occasion's clip in a frame that follows
   the cursor; phones get the clip inline.
5. **Getting started** (bone): the four steps and the inclusions list.
6. **Moments** `#moments` (bone): an editorial scatter of their reels and photos with captions (Lando's gallery),
   opening in the existing Lightbox.
7. **Reviews** `#reviews` (bone): one large serif quote at a time with name and context, Google 5.0.
8. **Book** `#book` (dark again): the enquiry form, restyled; same rules (`validateEnquiry`), flash on send,
   "You're on the list", **nothing is sent anywhere** (no HubSpot).
9. **Footer** (dark): giant ASTRO wordmark across the width.

## Constraints

- Static export on GitHub Pages; Next 16, React 19.3; no server.
- Tiers: `full` gets the live 3D (bloom, reflections); `light` (low-end, save-data, no WebGL) and `calm` (reduced
  motion) get a pre-rendered still of the same scene, no opening animation on calm.
- Phones are first-class: iPhone Safari must hold frame rate (DPR cap, no heavy post on small screens).
- Their copy and media only; no invented claims (pricing, specs).
- Accessibility: real text for every heading, focusable controls, skip for the opening, reduced motion honoured.

## Approaches considered

- **Live 3D robot in React Three Fiber (chosen):** the brand object, interactive, matches igloo/nixe. Risk: a
  stylised model has to look premium; mitigated with physical materials, studio light formers, bloom and grain.
- Pre-rendered video of a robot: smooth everywhere but not interactive and needs a 3D artist.
- Generated GLB from photos (image-to-3D): unpredictable topology and textures; fallback only.

## Stack

three 0.188, @react-three/fiber 9, @react-three/drei 10, @react-three/postprocessing 3, GSAP (ScrollTrigger),
Lenis. OGL and the CSS stage lights go.

## Builder's calls

- Model built from primitives (lathe body, sphere-cap face, torus eyes) in one component; no external model file.
- The 3D scene reads a plain mutable "rig" object that GSAP timelines and ScrollTrigger write to.
- Header switches ink between dark and bone from `[data-theme]` sections.
- Old scenes (floor plan, overheard, print, run sheet, reels strip, ticket, review stack), their labs and specs are
  deleted; git history keeps them.
- Boska and Satoshi load from Fontshare's own servers: the ITF licence allows self-hosting on a site but not
  distributing the files through a public repo, which this one is.
- A device the frame-rate probe downgrades after load swaps the live scene for the still (and an opening in progress
  cuts to its flash) rather than struggling on.
- Tapping Astro in the hero takes your picture: it smiles and the flash fires.
- The 3D bundle (~425 KB gzipped) is a dynamic import, fetched only on home and only for the live scene.

## 2026-12-22: the lively pass (supersedes mood and type above)

The user found the black stage dark and the flat print card cheap ("not lively"). Chosen with them:

- **Bright studio.** Astro stands in a warm white cyclorama lit like a product shot; the wall renders as the pages'
  bone, so the studio runs straight into them. The opening is now the studio lights clacking on in three banks from
  black, then the eyes powering on, a blink, a wave hello, and the pull-back to the hero.
- **Mona Sans** (variable width, OFL, self-hosted via next/font) replaces Boska and Satoshi. Headlines are 800 with a
  light accent word; each line springs up and snaps from 125% to normal width, and on desktop headlines widen with
  scroll speed and spring back.
- **Personality.** Eyes change per beat (wink, wide, happy), a groove every few seconds on the hero, the wave, and a
  face on the floating booking pill whose eyes follow the pointer down the page.
- **Prints rain down.** A print slides out of a slot under the screen, the camera tilts down to the empty floor, and
  twelve of their real prints tumble into a messy pile under "Memories, delivered instantly."
- **More faces.** A ribbon of their guests' photos and reel frames, two rows sliding opposite ways, faster on scroll.
- Weddings' hero moved to the light room to match; booking and footer stay dark.

## 2026-12-22: Moments becomes a morphing deck of their photos; the site stops jittering

**Why.** The Moments scatter left large empty gaps (a 12-column grid of mismatched heights, pushed apart by drift
parallax) and repeated what the photo ribbon above already shows. The user also found the site flickery and jittery,
then shared a reel of premotio.com (by Emotion): one deck of image cards that flies between formations as you scroll.

**Approaches considered.** The morphing deck as Moments (chosen). The deck ending in Astro's screen playing the
reels: most complete, longest. The deck in Occasions, with Moments as Astro's screen. (Before the reel, the user had
picked "Astro's screen" over a video wall and a sideways reel cinema; the deck replaces it.)

**Design (chosen by the user).** The section holds while you scroll. Their photos, prints and reel frames (about 40)
are one deck of cards in 3D that flies from a loose tumbling cloud into a ring, a tilted wall, a starburst and a deep
field, beside "Real guests, real nights." and a big list of their kinds of night (Weddings, Corporate, Birthdays,
Private & Galas) with an arrow on the current one. Click any card to open it full screen (reels play with sound).
Our own build of the technique, with Astro's media; nothing copied from premotio.

**Builder's calls.**
- Formations: cloud (intro), ring → Weddings, wall → Corporate, burst → Birthdays, field → Private & Galas; each
  occasion's own photos take the front slots of its formation.
- Cards are prints: the photo inside a thin white border, white on the back. Moving cards split their colours a
  little with speed (on the image, never on controls). The cards fly on an arc toward the camera between formations,
  each leaving at a slightly different moment.
- One WebGL draw call for all cards (an instanced mesh over a texture atlas built in the browser); a second canvas
  that only renders while the section is on screen; no post-processing.
- Phones: fewer cards, formations sized for a tall screen, the list compacted above the deck. Calm and light devices
  get a dense static grid of the same photos instead (no pinning).
- An "Open the gallery" button gives keyboard and screen-reader users the same full-screen viewer.

**Jitter (measured on the live site).** The scroll-speed headline stretch restyled the whole page and re-laid out
every headline on each scroll frame (about 30 dropped frames in a 4-second scroll; 2 without it): it goes, and
headlines still stretch and snap as they arrive. The 3D stops rendering once the stage is off screen, and the ribbon
measures itself on resize instead of every frame, easing its speed instead of jumping.

## 2026-12-22 (later): one ring, less scrolling, a smooth opening

**Why.** The page felt like too much scrolling (about 19 screens; the deck alone held for 5.4), the deck showed too
many effects, and the opening jittered: measured at a Retina pixel ratio, the 3D ran near 30 fps with a 0.2 s freeze
as it started, and two of its effects were steppy by design (lights clacking on in three jumps, eyes flickering on).

**Decided with the user.**
- Moments keeps one effect, the spinning ring, with no hold: a one-screen section; as it comes into view the cards fly
  in from a loose cloud and settle into the ring, which keeps turning as you scroll past. The list of kinds of night
  goes (it named formations that no longer exist); the title and "Open the gallery" stay.
- The robot story keeps every scene but closer together: beats a little over half a screen apart and a shorter rain
  of prints, about 7.5 screens down to about 4.5. The page drops from about 19 screens to about 12.

**Builder's calls.**
- The opening: the studio lights fade up in one move, the eyes power on without flickering, the 3D renders lighter
  on high-resolution screens (pixel ratio cap, cheaper anti-aliasing and shadows, chosen by measurement), materials
  start with placeholder textures where that avoids a recompile (the print; the screen's video material still compiles
  when its first frame arrives, measured as no slow frames), and the pixel ratio never changes during the shot.
- Beats overlap their full-screen boxes so each still lays out as before; only the current beat's copy shows, chosen
  from the scroll position.

## 2026-12-22 (evening): Astro rolls in, headlines are drafted, nothing bounces

**Why.** A clip popping up over the occasion names looked broken, and the text felt jumpy (headlines sprang past
their place and snapped back from wide). The user pointed at nixe.in's reveal: guide lines, then each line types in
as outlined letters behind a thin cursor, then fills in solid. They also wanted the robot to slide through and reveal
the text at the start.

**Decided with the user.**
- Occasions: the hover clip goes. Rows stay clean (hovered name dark, others grey, the arrow slides); nothing covers
  the words.
- The opening is replaced: the page opens on the bright studio, Astro rolls in from off-screen left, the headline
  appears behind it as it passes, and it stops at its spot (about 3 s).
- Headlines across the site are drafted like nixe's: each line types in as outlined letters with a thin cursor
  leading, then fills in solid, left to right; in the hero, timed to Astro rolling past.

**Builder's calls.**
- The roll-in: Astro rolls facing its way of travel, slows, turns to face you and smiles at its spot. The outline's
  edge follows Astro's trailing edge on screen (a pure helper projects its position through the hero camera); lines
  reaching past where it stops finish typing after; then each line fills, and the sub line, buttons, rating, header and
  booking pill fade in. No letterbox, timecode, status or visible Skip any more; any tap, wheel or key (even before the
  page is interactive) skips to the end. No camera flash in the opening (tapping Astro still takes your picture).
- If the 3D is late (over 2.5 s), on still-image devices, and on later visits in the session, Astro is already in
  place and the headline drafts in on its own; reduced motion just shows the words.
- The drafted reveal lives in the shared headline component: an outline copy (hidden from screen readers) types in,
  then the real text fills in. The story's beat titles draft in when their beat starts speaking.
- Nothing bounces: every overshooting spring (beat copy, booking pill, headlines) becomes a smooth ease-out.

## 2026-12-23: Black and white, an X-ray view, and Astro drawn from its model (after nixe.in)

**Why.** The user finds the site too white. They pointed at nixe.in: near-black "night" sections alternating with
paper ones, joined by a curved seam that glows blue; its X-ray theme (glowing white wireframe drawings, and an X-RAY
button that turns the page into an engineering drawing of itself); and asked for illustrations.

**Decided with the user.**
- Bright hero, dark below: Astro's white studio stays for the hero and the robot story. From the photo ribbon down,
  sections alternate night and paper, and the page ends on the dark footer with the name across it.
- X-ray is both a toggle and a drawing style. An X-RAY button turns the page into an engineering drawing: Astro
  becomes a glowing wireframe with its parts labelled in their own words, headlines turn to outlines with spec tags,
  and a sheet frame and section bar appear (Esc exits). The night sections carry X-ray drawings.
- The illustrations are Astro, drawn from its own 3D model: white-line drawings (an exploded view with construction
  lines and callouts, a three-quarter view, small drawings for the steps).
- Headlines go uppercase like nixe's, on thin guide lines, under numbered mono section labels ("01 / OCCASIONS").

**Approaches (the drawings).** (a) A live WebGL wireframe per section: true to the model, but every extra GPU context
costs frames, and this user notices jank. (b) Images rendered offline: crisp, but frozen, heavy, and they drift from the
model. (c) **Picked:** SVG computed from Astro's shape, using the same numbers the 3D robot is built from, projected to
lines when the page renders (in the static export, at build). Crisp at any density, cheap to scroll past, and drawn in
stroke by stroke like a plotter. For the X-ray view of the live robot, Astro's materials swap to one X-ray shader;
there is no second scene.

**Builder's calls.**
- **Order:** studio → Ribbon (night) → Occasions (paper) → Moments (night) → Steps (paper) → Included (night) →
  Reviews (paper) → Book (night, as now) → footer (ink, as now).
  - Night and paper are the existing dark and light themes, so the header's ink follows as it does now.
  - Each night-to-paper edge (Ribbon→Occasions, Moments→Steps, Included→Reviews) is a curved seam with a white-blue
    rim and a soft glow in Astro blue: decoration on a section edge, not a control.
  - Paper-to-night edges are a straight cut.
- **Section labels:** the kicker on each home section becomes a numbered mono label ("01 / OCCASIONS") on a hairline,
  with "ASTRO" at the right. Plates get faint column guides with + marks at the label row.
- **Headlines:**
  - Uppercase in CSS only: the page keeps their copy's case, so screen readers and copy are unchanged.
  - Each line sits between a cap-height and a baseline guide rule; the rules draw in from the left just before the
    outline types. Sizes are tuned so no word overflows a 320 px phone.
- **Drawings:**
  - Included (night): an exploded three-quarter Astro with four callouts in their words — face "Interacting with
    guests", screen "Personalised welcome screen", print slot "Unlimited instant prints", base "Roaming coverage".
  - Book (night): a three-quarter Astro beside the form, on wide screens.
  - Steps (paper): a small ink drawing per step — a date on the screen (Book), dimension marks (Setup), a flash and a
    frame (Capture), a print sliding out (Print & Share).
  - Lines facing away are fainter, so depth reads through the X-ray. The drawings draw themselves in once, when
    scrolled to; reduced motion shows them drawn. They are decorative and hidden from screen readers (the list and
    steps say the same in words).
- **X-ray view:**
  - The button sits bottom-left (the Book pill holds bottom-right on desktop and the centre on phones); it is a round
    icon on phones. Its pressed state is announced; Esc or the button exits.
  - In X-ray, the studio goes dark and Astro turns to a glowing see-through wireframe. Its shader is compiled ahead,
    so switching doesn't stall. The same four parts are labelled.
  - Headlines show their outline with a spec tag ("H2 · MONA SANS 800 · CAPS"); buttons get a dashed outline and their
    measured size.
  - Photos and video become X-ray negatives (grey, inverted).
  - A sheet frame (1–8 across, A–E down) appears with a bar naming the section under the middle of the screen
    ("§ ASTRO · OCCASIONS · SHEET 03/09 · ESC TO EXIT").
  - On the still-image and calm tiers, the still of Astro becomes a negative.
- **Scope:** the home page this round. The shared Included section is night wherever it appears; the occasion pages
  otherwise keep their look.
- **Budget:** scrolling and the opening stay as smooth as now, measured before calling it done.

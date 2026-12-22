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

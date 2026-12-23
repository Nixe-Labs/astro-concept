# Moments as a morphing deck, and a site that stops jittering — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the measured causes of scroll jank, and replace the gappy Moments scatter with one deck of their photos that flies between formations as you scroll.

**Architecture:** Three small fixes to existing components (SmoothScroll, Stage/AstroScene, Ribbon). A pure module (`src/lib/deck.ts`) lays out the formations and the scroll timing; a lazy R3F scene draws the deck as one instanced mesh over a texture atlas; Moments holds a sticky frame with the copy, the list and the canvas, and reuses the Lightbox.

**Tech Stack:** Next 16 static export, React 19, GSAP + Lenis, React Three Fiber 9 / three 0.187, Playwright e2e, node:test units.

**Spec:** `docs/superpowers/specs/2026-12-21-astro-3d-redesign-design.md` (section "2026-12-22: Moments becomes a morphing deck of their photos; the site stops jittering")

## Global Constraints

- Their copy and media only; no invented claims. Event names below are cut from their own reel captions.
- No gradient fills or coloured glows on controls; buttons stay flat (Astro blue `#0066FF` primary).
- Tiers: `full` autoplays; `light` and `calm` start paused on the poster (tap to play); `calm` never auto-advances.
- Phones first-class: no horizontal overflow (home.spec checks it), one video decoding at a time.
- Don't let a rule set both `translate` and `transform` (the CSS minifier drops `translate`).
- Commit or push only when the user asks.
- e2e runs against the static export: `npm run build`, serve `out/` on 3277, `E2E_BASE=http://127.0.0.1:3277 npx playwright test`.

## Review Focus

- A device without WebGL, or calm/light tiers: a dense static grid of the same photos, no pinning, nothing blank. Test in Task 5.
- Clicking a card mid-flight opens the right photo (the one under the pointer), and the viewer's next/previous follow the deck's order. Picking only works if the instanced mesh's bounding sphere covers everywhere cards fly (set it once, large). Checked by hand in a GPU browser in Task 5 (headless WebGL is a slow software renderer).
- Arriving by link at `#moments` or `#steps` (mid-page): the deck shows the formation for that scroll position, not the cloud stuck. Test in Task 5.
- Scrolling away: the deck canvas stops rendering. Verified in Task 5 with the idle measurement from Task 2.
- Phones: the sticky frame fits one screen without sideways overflow. Covered by home.spec's overflow sweep (Task 6).

---

### Task 1: Headlines stop restyling the whole page on every scroll frame

**Files:**
- Modify: `src/components/shell/SmoothScroll.tsx` (the `lenis.on("scroll", …)` block that writes `--wd`, and its cleanup)
- Modify: `src/app/globals.css` (`.t-display`: drop `font-stretch: var(--wd, 100%)`, its `transition`, and the `--wd` comment)
- Test: `tests/e2e/jitter.spec.ts` (new)

- [ ] **Step 1: Write the failing test** — `test("scrolling never writes a page-wide style variable")`: desktop only (`test.skip(!!isMobile)`), `goto("/?intro=0")`, `mouse.move(700, 450)`, 20 × `mouse.wheel(0, 140)` with 30 ms gaps, wait 800 ms, then `expect(await page.evaluate(() => document.documentElement.style.cssText)).not.toContain("--wd")`.
- [ ] **Step 2: Run it, expect FAIL** — `E2E_BASE=http://localhost:3100 npx playwright test tests/e2e/jitter.spec.ts --project=desktop-chromium` → fails on `--wd: …`.
- [ ] **Step 3: Implement** — back to `lenis.on("scroll", ScrollTrigger.update)`; remove the `--wd` cleanup line; `.t-display` keeps weight/tracking only. The RackTitle entrance (`ui-stretch` keyframes) stays.
- [ ] **Step 4: Run it, expect PASS.**

### Task 2: The 3D stops rendering when the stage is off screen

**Files:**
- Modify: `src/components/home/Stage.tsx` (IntersectionObserver on the `.st` root → `active` state, default `true`)
- Modify: `src/components/astro/AstroScene.tsx` (`SceneProps.active?: boolean`, default `true`)
- Test: one-off `scratchpad/idle.mjs` (not committed)

**Interfaces:**
- Produces: `AstroScene({ …, active?: boolean })` → `<Canvas frameloop={active ? "always" : "never"}>`; while `!active` the screen's current `<video>` is paused, resumed on return.

- [ ] **Step 1: Write the one-off measurement** — Playwright: `/?intro=0`, wait for `.st-canvas canvas`, scroll to `#book`, wait 1 s, read CDP `ScriptDuration` before and after a 3 s idle; print the difference in ms.
- [ ] **Step 2: Run it against the current build, record the number** (expected: hundreds of ms — the R3F loop).
- [ ] **Step 3: Implement** — observer `rootMargin: "10% 0px"`; pass `active` through `Astro` to pause/resume its cached clip.
- [ ] **Step 4: Rerun, expect under 60 ms**; scroll back to the top and confirm the hero still animates (screenshot).

### Task 3: The ribbon measures itself on resize and eases its speed

**Files:**
- Modify: `src/components/home/Ribbon.tsx`

- [ ] **Step 1: Implement** — `half[i]` from a `ResizeObserver` on each track (`scrollWidth / 2`), never read inside the ticker; `speed += (target - speed) * 0.08` per tick, where `target = 1 + min(|lenis.velocity| * 0.12, 6)`.
- [ ] **Step 2: Verify** — rerun the jank measurement (`scratchpad/jank.mjs base <local url>`): over-20 ms frames ≤ 8 and RecalcStyle time under 400 ms for the 4 s scroll (was 30 / ~1650 ms).

### Task 4: The deck's formations and timing (pure, unit-tested)

**Files:**
- Create: `src/lib/deck.ts`
- Test: `tests/unit/deck.test.ts`

**Interfaces:**
- Produces:
  - `type Occasion = "weddings" | "corporate" | "birthdays" | "galas"`
  - `type Pose = { p: [number, number, number]; q: [number, number, number, number]; s: number }` (position, quaternion, scale)
  - `const FORMATIONS = ["cloud", "ring", "wall", "burst", "field"] as const` and `const FOCUS: (Occasion | null)[] = [null, "weddings", "corporate", "birthdays", "galas"]`
  - `layout(kind: (typeof FORMATIONS)[number], n: number, tall: boolean): Pose[]` — deterministic (seeded); slot 0 is the most prominent, prominence falling with the index.
  - `assign(cats: Occasion[], focus: Occasion | null): number[]` — slot index per card; the focus occasion's cards take the lowest slots, others keep their order.
  - `stageAt(s: number): { from: number; to: number; t: number }` — `s` in screens (0 … FORMATIONS.length − 1); holds each formation for the outer 20 % of its segment.
  - `flight(t: number, delay: number): number` — a card's own progress (0…1, monotonic), `delay` in [0, 0.35].

- [ ] **Step 1: Write the failing tests** — `layout` returns `n` poses for every kind and is identical on a second call; `ring` poses all sit at the same distance from the y axis; `wall` poses share one plane (normal · p constant within 1e-6); `assign` with focus `"weddings"` puts every wedding card in a lower slot than every other card and is a permutation of `0…n-1`; `stageAt(1)` is `{ from: 1, to: 1, t: 0 }`-equivalent (no motion), `stageAt(1.5).t` is 0.5, `stageAt(9)` holds the last formation; `flight` is 0 at 0, 1 at 1 for any delay, monotonic.
- [ ] **Step 2: Run them, expect FAIL** — `npm run test:unit`.
- [ ] **Step 3: Implement** `src/lib/deck.ts` (no three.js import: plain arrays; quaternions from Euler via a small helper).
- [ ] **Step 4: Run them, expect PASS.**

### Task 5: Moments becomes the deck

**Files:**
- Create: `src/components/home/DeckScene.tsx` (R3F, loaded with `next/dynamic`, `ssr: false`)
- Rewrite: `src/components/home/Moments.tsx`, `src/styles/mo.css`
- Test: `tests/e2e/moments.spec.ts` (new)

**Interfaces:**
- Consumes: Task 4's `layout`, `assign`, `stageAt`, `flight`, `FORMATIONS`, `FOCUS`; `Lightbox({ items, index, onClose, onIndex })`; media from `@/lib/media`; `useTier`.
- Produces: `DeckScene({ items: { src: string; cat: Occasion }[]; progress: { current: number }; active: boolean; onPick: (i: number) => void; tall: boolean })`; section `#moments` (id unchanged).

The deck (≈38 cards, ≈26 on phones), with each card's occasion: the four print sets (`printSets.wedding/corporate/birthday/gala`, by set); the ten reels by their caption (wedding reception, Punjabi wedding, wedding → weddings; corporate event, corporate function, venue activation → corporate; 18th birthday → birthdays; Bridal Expo at Fleur, gala, neon-lit venue → galas); `reviewPhotos` 1, 4, 5 → weddings, 2 → birthdays, 3 → corporate, 6 → galas; `photos.scanpan2, 5, 7, 8, 9, 10` → corporate. Reels use their poster on the card and open as video.

List copy (in order, the arrow on the current one): "Weddings", "Corporate", "Birthdays", "Private & Galas". Header copy unchanged ("Moments", "Real guests, / real nights."). Button: "Open the gallery".

- [ ] **Step 1: Write the failing tests** (`/?tier=full&intro=0`):
  - `test("the list follows the deck as you scroll")`: scroll to `#moments` top + 1.2 screens → the "Weddings" item has `aria-current="true"`; + 2 screens → "Corporate".
  - `test("Open the gallery opens the viewer")`: click "Open the gallery" → dialog visible, counter `01 /`; Escape closes it.
  - `test("calm visitors get the grid, not the deck")`: `/?tier=calm&intro=0` → `#moments canvas` count 0, `.mo-grid img` count ≥ 20, section height under 3 screens.
  - `test("a link to #steps lands past the deck")`: `/?intro=0#steps` → `#steps` in viewport.
- [ ] **Step 2: Run them, expect FAIL.**
- [ ] **Step 3: Implement** — section height `(FORMATIONS.length + 0.4) × 100lvh` with a sticky 100lvh frame; scroll position → `progress.current` (screens into the section); the list's current item from `stageAt(...)`. DeckScene: atlas (8 × 5 cells of 256 × 320 with 4 px gutters) drawn from the loaded images; a `ShaderMaterial` on an `instancedMesh` (per-instance `aCell` vec4, `aSpeed` float): white border at 4 %, white back face, rounded corners by discard, red/blue offset by `aSpeed`; per frame each card's pose = slerp/lerp between its slots in the two formations at `flight(t, delay)`, plus an arc toward the camera (`z += sin(π·t) × 1.6`) and a slow idle drift; damped progress (`1 − e^(−6·dt)`); `frameloop` `"always"` only while the section is on screen; DPR ≤ 1.75 (1.5 on phones); click → `onPick(instanceId)`; hover → `data-cursor="frame"`. Calm/light: `.mo-grid` of the same photos.
- [ ] **Step 4: Run them, expect PASS**; run the idle measurement (Task 2) at `#steps` → under 60 ms.

### Task 6: Verify everything

- [ ] `npm run typecheck`, `npm run test:unit` (37 pass).
- [ ] `npm run build`, serve on 3277, full e2e on both projects: all pass (1 skipped by design).
- [ ] Jank measurement on the local build: over-20 ms frames ≤ 8 (live baseline 30).
- [ ] Screenshots of every formation on desktop and phone, and one mid-flight.

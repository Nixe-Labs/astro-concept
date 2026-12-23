# Astro rolls in, drafted headlines, nothing bounces — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the Occasions hover clip, give every headline nixe's drafted reveal with no bounce anywhere, and replace the opening with Astro rolling in and revealing the headline behind it.

**Architecture:** Occasions loses its cursor-following preview. `RackTitle` renders each line twice (an aria-hidden outline copy and the real text) with a caret; CSS registered properties (`--p`, `--f`) drive the outline's typing and the text's fill, either by keyframes (auto) or set per frame by the opening (driven). The opening becomes one GSAP timeline that glides Astro in (rig `glide`/`turn`) and drives the hero headline's outline edge from Astro's trailing edge on screen (`screenX` in rig.ts).

**Tech Stack:** Next 16 static export, React 19, GSAP, R3F, Playwright, node:test.

**Spec:** `docs/superpowers/specs/2026-12-21-astro-3d-redesign-design.md` (section "2026-12-22 (evening): Astro rolls in, headlines are drafted, nothing bounces")

## Global Constraints

- Their copy only; no gradient fills or coloured glows on controls; flat Astro blue buttons.
- Tiers: `full` live 3D; `light` still image; `calm` no motion (words simply show).
- Phones first-class; no sideways overflow.
- Don't let a rule set both `translate` and `transform`.
- Commit or push only when the user asks; branch `moments-deck`.
- e2e against the static export on 3277: `E2E_BASE=http://127.0.0.1:3277 npx playwright test`.

## Review Focus

- Screen readers read each headline once (the outline copy is hidden from them); a heading's accessible name is unchanged. Test in Task 2.
- A skip at any moment (tap, wheel, key, even before the page is interactive) lands on the finished hero with the headline whole. Test in Task 3.
- A slow or missing 3D (still image, light tier, or over 2.5 s to draw): the headline still drafts in on its own and the page unlocks. Test in Task 3 (light tier).
- Reduced motion: no typing, no rolling; words are simply there. Test in Task 2.
- Scrolling back and forth through the story re-drafts each beat title cleanly (no half-filled leftovers). Test in Task 2.

---

### Task 1: Occasions without the hover clip

**Files:** Modify `src/components/home/Occasions.tsx` (drop the floating clip, its pointer tracking and the LazyVideo import; keep the hover state that greys the other rows), `src/styles/oc.css` (drop `.oc-float*`). Test: `tests/e2e/occasions.spec.ts` (new).

- [ ] **Step 1: Write the failing test** — `test("hovering an occasion plays nothing over the names")`: desktop only; `/?tier=full&intro=0`, scroll `#occasions` into view, hover the "Weddings" row; `expect(page.locator("#occasions video")).toHaveCount(0)`; the element at the centre of the "Weddings" title is inside `.oc-row__t`.
- [ ] **Step 2: Run, expect FAIL** (a video exists; the float covers the title).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run, expect PASS.**

### Task 2: Drafted headlines; nothing bounces

**Files:** Create `src/lib/draft.ts` (pure timing). Modify `src/components/ui/RackTitle.tsx`, `src/styles/ui.css`, `src/app/globals.css` (remove `--ease-spring`), `src/styles/st.css` and `src/styles/shell.css` (springs → `--ease-out`), `src/components/home/Story.tsx` (beat titles become RackTitles; Story toggles `is-in` on the title with its beat). Test: `tests/unit/draft.test.ts`, `tests/e2e/headlines.spec.ts`.

**Interfaces:**
- `textLength(node: ReactNode): number` — characters of a line (strings, numbers, elements' children).
- `draftTimes(lengths: number[], delay = 0): { t0: number; td: number; tf: number }[]` — seconds: line `i` starts at `delay + i × 0.22`; typing lasts `clamp(len × 0.035, 0.35, 0.9)`; its fill starts `td + 0.05` after it starts.
- `RackTitle` props unchanged. Per line: `<span class="ui-rack__line"><span class="ui-rack__ink">` holding `.ui-rack__out` (aria-hidden outline copy), `.ui-rack__fill` (the text), `.ui-rack__caret` (aria-hidden). Classes on the title: `is-in` (auto draft), `is-driven` (the opening sets `--p` per line inline), `is-filled` (fill runs, driven mode), `is-drafted` (final state, no animation).

- [ ] **Step 1: Write the failing tests** — unit: `textLength` of `"Real guests,"` is 12 and of `<em>real nights.</em>` is 12; `draftTimes([12, 12])` starts line 2 0.22 s after line 1, `td` within [0.35, 0.9], `tf > t0 + td`. e2e: `test("headlines are drafted: an outline types in, then the words fill")` (scroll to `#occasions`: `#oc-t .ui-rack__out` count = 2, then within 4 s the fill shows the whole line); `test("a drafted headline reads once")` (`getByRole("heading", { name: "Perfect for every occasion." })` visible; outline copies `aria-hidden`); `test("nothing on the page bounces")` (no element's computed transition or animation timing contains `1.56`); `test("reduced motion shows the words without typing")` (`?tier=calm`: no running animation on `.ui-rack__out`, fill visible); `test("a beat title drafts again when its beat speaks again")` (light tier: beat 2 → beat 1 → beat 2; beat 2's title ends whole).
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** — `@property --p/--f` (percentage, initial 0%); `.ui-rack__out` stroked (`-webkit-text-stroke: 1px currentColor; color: transparent`) and clipped to `--p`; `.ui-rack__fill` clipped to `--f`; caret at `left: var(--p)`, shown only while its line types; keyframes `ui-draft` (`--p` 0→100%, linear) and `ui-fill` (`--f` 0→100%, ease-out 0.6 s); calm and no-JS: text shown, outline and caret hidden. Remove `ui-stretch` and every overshoot spring.
- [ ] **Step 4: Run, expect PASS**; the existing suite's heading checks still pass.

### Task 3: Astro rolls in and reveals the headline

**Files:** Modify `src/lib/rig.ts` (add `screenX`, `worldXAt`, `ROLL`), `src/components/home/Opening.tsx` (rewrite), `src/styles/in.css` (only the intro-time rules), `src/components/home/Stage.tsx` (`entrance()`: studio lit and Astro in place, no power-up from black), `src/styles/st.css` (drop the intro's black canvas). Test: `tests/unit/rig.test.ts` (add), `tests/e2e/opening.spec.ts` (update).

**Interfaces:**
- `screenX(worldX: number, w: number, h: number, tall: boolean): number` — CSS px of a world x on the hero shot with its framing (depth = hero shot distance × framing back; `px = w × (0.5 + ndc / 2 + frameX)`).
- `worldXAt(px, w, h, tall)` — its inverse.
- `ROLL = { half: 0.95, turn: 0.9, duration: 2.2 }` — Astro's half-width (world units), its heading while rolling, the roll's length (s).

- [ ] **Step 1: Write the failing tests** — unit: `screenX(0, 1440, 900, false)` = 1440 × 0.7; `screenX(0, 390, 844, true)` = 195; increasing in `worldX`; `worldXAt(screenX(x)) ≈ x`. e2e: `test("the opening covers nothing: no bars, no timecode")` (fresh visit: no `.in__bar`, no "Skip intro" button; the hero section is in view while `data-intro` is 1); `test("a fresh visit ends on the whole headline and hands back")` (within 15 s `data-intro` is 0 and the hero headline's text is fully shown); `test("any key skips to the finished hero")` (press a key early: within 2 s `data-intro` 0 and the headline whole); `test("on a still-image device the headline drafts in and the page unlocks")` (`?tier=light` fresh visit).
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** — on scene ready (within 2.5 s): hero shot, studio lit, eyes and screen on, `glide` from `worldXAt(-40) − half` to 0 over 2.2 s (`power2.out`), `turn` 0.9 → 0 from 1.2 s, smile at the stop; each tick the hero title (`is-driven`) gets `--p` per line from `screenX(live.glide − half)`, never decreasing; at the stop unfinished lines type to 100 % over 0.35 s, then `is-filled`; then hand over (unlock, `intro: "done"`, `is-drafted`). Skip or late scene or still image → end state at once (headline auto-drafts if not yet drawn). Keep the pre-hydration skip and once-per-session; a 7 s hard cap hands over regardless.
- [ ] **Step 4: Run, expect PASS**; `deep-link`, `navigation`, `home` specs still pass.

### Task 4: Verify everything

- [ ] Typecheck, unit, build, full e2e on both projects (all pass, skips by design).
- [ ] GPU screenshots: the roll-in at 0.3 / 0.9 / 1.5 / 2.2 / 3 s on desktop and phone (headline appearing behind Astro), a drafted section title mid-typing, the Occasions hover.
- [ ] `opening.mjs` at pixel ratio 2 on mains power (not battery): ≤ 12 slow frames.

# One ring, less scrolling, a smooth opening — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the opening smooth on high-resolution screens, bring the robot story's scenes closer together, and turn Moments into a one-screen section with a single spinning ring.

**Architecture:** Opening: smooth tweens in `Opening.tsx`/`Robot.tsx` and a lighter render configuration in `AstroScene.tsx`, chosen by measurement. Story: beats overlap their full-screen boxes (CSS) and the camera's beat index divides scroll by the new step (Story.tsx). Moments: `deck.ts` shrinks to the cloud and ring layouts plus pure scroll helpers; DeckScene flies the cards from cloud to ring by the section's travel through the viewport.

**Tech Stack:** Next 16 static export, React 19, GSAP + Lenis, R3F 9 / three 0.187 / @react-three/postprocessing, Playwright, node:test.

**Spec:** `docs/superpowers/specs/2026-12-21-astro-3d-redesign-design.md` (section "2026-12-22 (later): one ring, less scrolling, a smooth opening")

## Global Constraints

- Their copy and media only; no gradient fills or coloured glows on controls.
- Tiers: `full` gets the live 3D; `light`/`calm` get stills and the grid; calm never animates.
- Phones first-class; no sideways overflow (home.spec sweeps it).
- Don't let a rule set both `translate` and `transform` (the CSS minifier drops `translate`).
- Commit or push only when the user asks; work on branch `moments-deck`.
- e2e against the static export: `npm run build`, serve `out/` on 3277, `E2E_BASE=http://127.0.0.1:3277 npx playwright test`.

## Review Focus

- A slow GPU or Low Power Mode: the opening still runs smoothly to the hero; the pixel ratio never changes mid-shot. Checked by the Task 1 measurement at pixel ratio 2.
- Scrolling back up through the story: the camera and the visible copy stay in step. Test in Task 2.
- Deep links into the shorter page (`#how`, `#moments`, `#steps`): land on their section. Existing deep-link specs plus the Task 3 `#steps` test, run in Task 4.
- Entering Moments from below or from above: the ring assembles either way (it depends only on the section's position). Unit test in Task 3.
- Landscape phones: the one-screen Moments still fits its copy. Test in Task 3.

---

### Task 1: The opening is smooth

**Files:**
- Modify: `src/components/home/Opening.tsx` (the three `bank()` light steps → one tween), `src/components/astro/Robot.tsx` (no power-on flicker; display and paper materials start with a 1×1 placeholder map), `src/components/astro/AstroScene.tsx` (render settings chosen in step 2; `PerformanceMonitor` lowers the pixel ratio only after the opening)
- Test: one-off `scratchpad/opening.mjs` (records frame times, shader links, texture uploads at pixel ratio 2)

- [ ] **Step 1: Baseline** — `node scratchpad/opening.mjs` against the current export. Recorded: 98 of 493 frames over 25 ms in 10 s, a 200 ms freeze at start, ~34 ms frames throughout.
- [ ] **Step 2: Measure render-cost variants** on the hero (pixel ratio 2, 5 s idle, frames over 25 ms): baseline, pixel-ratio cap 1.5, composer multisampling 0, contact shadows at 256, shadow map 512. Pick the smallest set that brings slow frames under 5 %. Ledger the numbers and the choice.
- [ ] **Step 3: Implement** — lights: `to(rig, { stage: 1, duration: 1.1, ease: "power2.inOut" }, 0.4)` with one tick; eyes: drop the `flick` term; placeholder maps so swapping in the video or print texture never recompiles; the chosen render settings; `onDecline` acts only when `useStage.getState().intro === "done"`.
- [ ] **Step 4: Verify** — `opening.mjs` again: frames over 25 ms ≤ 12 in 10 s, and no frame over 60 ms after the first second.

### Task 2: The story's scenes come closer together

**Files:**
- Modify: `src/styles/st.css` (beats and the rain overlap: each starts 60lvh after the previous; rain `160lvh`), `src/components/home/Story.tsx` (`STEP = 0.6`; `s = scrolled / (STEP × innerHeight)`; the current beat's copy shown from `Math.round(s)`, replacing the IntersectionObserver)
- Test: `tests/e2e/story.spec.ts` (new)

- [ ] **Step 1: Write the failing tests** (`/?intro=0`):
  - `test("the robot story takes under five screens")`: `.st` height ÷ innerHeight ≤ 4.8.
  - `test("one beat speaks at a time, in step with the scroll")`: scroll to `.st` top + 2 × 0.6 screens → exactly one `.st-beat.is-in`, containing "It snaps."; back to + 1 × 0.6 → the one is "It roams.".
- [ ] **Step 2: Run, expect FAIL** (height 7.6; the IO shows "It roams." at 1.2 screens).
- [ ] **Step 3: Implement** — `.st-beat { margin-top: calc(60lvh - 100lvh) }` (the first beat overlaps the hero the same way; keep in step with `STEP`), `.st-rain { margin-top: -40lvh; height: 160lvh }`; Story sets `is-in` on the beat at `Math.round(s)` (1…4) only; rain trigger unchanged.
- [ ] **Step 4: Run, expect PASS**; `npx playwright test tests/e2e/deep-link.spec.ts tests/e2e/opening.spec.ts` still pass.

### Task 3: Moments is one spinning ring with no hold

**Files:**
- Modify: `src/lib/deck.ts` (keep `Pose`, `layout` for `"cloud" | "ring"`, `flight`; drop the wall, burst, field, `FORMATIONS`, `FOCUS`, `assign`, `stageAt`, `spinAt`; add `travel`, `arrival`, `ringTurn`), `src/components/home/DeckScene.tsx`, `src/components/home/Moments.tsx`, `src/styles/mo.css`
- Test: `tests/unit/deck.test.ts` (rewritten), `tests/e2e/moments.spec.ts` (updated)

**Interfaces:**
- Produces (deck.ts):
  - `layout(kind: "cloud" | "ring", n: number, tall: boolean): Pose[]` (deterministic; ring slot 0 faces the camera)
  - `travel(top: number, height: number, vh: number): number` — 0 when the section's top meets the viewport's bottom, 1 when its bottom meets the viewport's top, clamped.
  - `arrival(p: number): number` — 0 up to p = 0.1, 1 from p = 0.45, linear between.
  - `ringTurn(p: number, time: number): number` — radians: `(p − 0.5) × 2.4 + sin(time × 0.25) × 0.3`.
  - `flight(t, delay)` unchanged.
- DeckScene: `progress` now carries `travel` (0…1); props otherwise unchanged (`items, count, progress, active, onPick, tall`).

- [ ] **Step 1: Write the failing tests** — unit: `travel` is 0 / 0.5 / 1 at entering / centred / leaving and clamps outside; `arrival` is 0 at 0.1, 1 at 0.45 and monotonic, and depends only on `p` (entering from above at p = 0.9 is still 1); `ringTurn(0.5, t)` stays within ±0.3 for any `t` and the ring's front cards keep facing the camera; `layout` is deterministic for both kinds and the ring's radius constant. e2e: `test("Moments takes one screen")` (full tier: height ÷ innerHeight ≤ 1.05); landscape test checks the button against the section's bottom with the section's top at the viewport top; the list test goes.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** — DeckScene per frame: `a = arrival(smoothed p)`; each card: `f = flight(a, delay)`, pose = lerp/slerp from its cloud pose (with the tumble) to its ring pose (turned by `ringTurn`), arc toward the camera; Moments: one-screen section, progress from `travel(rect.top, rect.height, innerHeight)`, no list; mo.css: full tier `.mo { height: 100lvh }`, frame not sticky, list styles removed.
- [ ] **Step 4: Run, expect PASS.**

### Task 4: Verify everything

- [ ] `npm run typecheck`, `npm run test:unit`, `npm run build`, full e2e on both projects (all pass, skips by design).
- [ ] The home page measures under 13 screens tall on desktop (was about 19).
- [ ] `jank.mjs` at pixel ratio 1 and 2: over-20 ms frames ≤ 8 at ratio 1; record ratio 2.
- [ ] `opening.mjs` at pixel ratio 2 meets Task 1's bar.
- [ ] Screenshots: opening frames, two story beats, the ring arriving and settled, on desktop and phone.

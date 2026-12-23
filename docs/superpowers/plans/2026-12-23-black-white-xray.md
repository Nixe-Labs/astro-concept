# Black and white, an X-ray view, Astro drawn from its model — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Below the bright studio, alternate nixe-style night and paper sections with glowing seams; uppercase drafted headlines on guide lines; X-ray line drawings of Astro computed from its 3D shape; and an X-RAY view that turns the page (and the live robot) into an engineering drawing.

**Architecture:** Night/paper are the existing `data-theme` dark/light tokens plus a `.pl-seam` edge. Astro's dimensions move to `src/lib/astroShape.ts`, shared by `Robot.tsx` and a pure projector `src/lib/xray.ts` that `XrayAstro` renders as SVG. The X-ray view is `html.xray` (CSS overlays and filters) plus `rig.xray`, which the 3D scene reads to darken the studio and swap Astro to one precompiled X-ray shader.

**Tech Stack:** Next 16 static export, React 19, R3F 9 / three 0.187 / drei, GSAP, Playwright, node:test.

**Spec:** `docs/superpowers/specs/2026-12-21-astro-3d-redesign-design.md` (section "2026-12-23: Black and white, an X-ray view, and Astro drawn from its model")

## Global Constraints

- Their copy only. Callouts/labels: "Interacting with guests", "Personalised welcome screen", "Unlimited instant prints", "Roaming coverage". No invented specs.
- Buttons stay flat Astro blue `#0066FF`; the only glow is the seam (a section edge, not a control).
- Tiers: `full` live 3D; `light` still; `calm` no motion (drawings shown drawn, no typing).
- Phones first-class: no sideways overflow at 320 px.
- Don't let a rule set both `translate` and `transform`.
- Commit or push only when the user asks; branch `moments-deck`.
- e2e: `E2E_BASE=http://127.0.0.1:3277 npx playwright test` against the static export.
- Scrolling: `jank.mjs` on the local build ≤ 3 frames over 20 ms (now 0).

## Review Focus

- The header's ink over every night section (and over the seams): readable everywhere while scrolling. Test in Task 1.
- Uppercase on a 320 px phone: no word overflows the screen (a per-word ink can't wrap inside a word). Test in Task 2.
- X-ray view and focus: the button is reachable by keyboard, announces its state, and Esc works wherever focus is; leaving X-ray restores everything (no stuck filters or outlines). Test in Task 4.
- X-ray view on the still-image and calm tiers: still meaningful (the still turns negative), no motion on calm. Test in Task 5.
- The drawings draw in only once and never cost scroll frames (merged paths, no CSS filters). Checked by `jank.mjs` in Task 6; e2e checks they are drawn after a while in Task 3.

---

### Task 1: Night and paper plates, glowing seams, numbered labels

**Files:** Modify `src/components/home/{Ribbon,Moments,Occasions,Steps,Reviews,Book}.tsx`, `src/components/occasion/Included.tsx` (themes, seam class, numbered labels); `src/styles/{rb,mo}.css` (bone literals → theme tokens); `src/styles/ui.css` (`.pl-seam`, `.ui-num`, plate guides). Test: `tests/e2e/plates.spec.ts` (new).

**Interfaces:** Labels render `<p class="t-label ui-num"><span aria-hidden>01 / </span>Occasions<span class="ui-num__brand" aria-hidden>Astro</span></p>`. Numbers: Occasions 01, Moments 02, Steps 03, Included 04, Reviews 05, Book 06. `.pl-seam` on a night section draws its curved, glowing bottom edge over the paper below.

- [ ] **Step 1: Write the failing tests:**
  - `test("below the studio, sections alternate night and paper")`: in DOM order, the `data-theme` of `.rb, #occasions, #moments, #steps, #included, #reviews-*, #book` equals `dark, light, dark, light, dark, light, dark`.
  - `test("each night section meets the paper below on a glowing seam")`: `.rb, #moments, #included` have `.pl-seam`; the computed `box-shadow` of their `::after` contains Astro blue.
  - `test("section labels are numbered")`: `#occasions .ui-num` text starts "01 / ", `#book .ui-num` starts "06 / ".
  - `test("the header takes light ink over a night section")`: scroll `#moments` under the header → `html[data-nav="dark"]`.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** `.pl-seam` = `position: relative; z-index: 1` plus `::after` (full-bleed, about 6vw tall, below the section, `background: var(--bg)`, bottom radius `50% / 100%`, box-shadow rim `#fff` → `#0066FF` → soft blue). The next section's top padding clears it. The Moments scrim gradients use `var(--bg)` → transparent.
- [ ] **Step 4: Run, expect PASS**; `home`, `moments`, `occasions`, `story` specs still pass.

### Task 2: Uppercase headlines on guide lines

**Files:** Modify `src/app/globals.css` (`.t-display` uppercase, tracking, sizes), `src/styles/ui.css` (line guides), `src/components/ui/RackTitle.tsx` (per-line `--g0`, the guide start). Test: `tests/e2e/headlines.spec.ts` (add).

- [ ] **Step 1: Write the failing tests:**
  - `test("headlines are uppercase, on guide lines that draw in")`: `#oc-t` computed `text-transform` is `uppercase`; after drafting, every `#oc-t .ui-rack__line`'s `::before` and `::after` has a computed `transform` of `none` or the identity matrix.
  - `test("on a 320px phone no headline word overflows the screen")`: viewport 320×640, home `?tier=light&intro=0`; `scrollWidth ≤ 320`; every `.ui-rack__ink` lies within the viewport's width.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** Guides are `.ui-rack__line::before` (cap height) and `::after` (baseline): hairlines in `var(--line-2)`, `scaleX(0 → 1)` from the left over 0.5 s, starting at `--g0` (the line's `t0` − 0.15 s, floored at 0). The driven hero shows them at the roll's start. Calm and no-JS show them drawn.
- [ ] **Step 4: Run, expect PASS**; the full headline and opening specs still pass.

### Task 3: Astro drawn from its model

**Files:** Create `src/lib/astroShape.ts` (Robot's dimensions, moved; `PARTS` anchors; `PART_LABELS`), `src/lib/xray.ts`, `src/components/ui/XrayAstro.tsx`, `src/styles/xr.css` (drawing styles). Modify `src/components/astro/Robot.tsx` (import the shape; no visual change), `src/components/occasion/Included.tsx`, `src/components/home/Book.tsx`, `src/components/home/Steps.tsx`. Test: `tests/unit/xray.test.ts`, `tests/e2e/drawings.spec.ts` (new).

**Interfaces:**
- `drawAstro(o: { yaw: number; pitch?: number; explode?: number; print?: number; screen?: "date"; rays?: boolean; dims?: boolean }): { viewBox: string; front: string; back: string; guide: string; anchors: Record<"head" | "screen" | "slot" | "base", [number, number]> }`.
  - Rings and meridians of the lathe body and the head; ears, shoulders, arms, screen and display, the print slot, plus the extras.
  - Turned by `yaw`, tipped by `pitch`, with parts pulled apart by `explode`. Orthographic, y down.
  - `front` and `back` are the parts of each line facing toward and away from the viewer; `guide` is the axis, ground and dimension lines.
- `<XrayAstro view="exploded" | "three-quarter" | "book" | "setup" | "capture" | "print" callouts?: boolean className?: string />`.
  - Renders `svg[aria-hidden]` with `pathLength=1` paths (a wide faint copy for glow, then the line) and draws in once when in view (`is-in`).
  - Callouts are HTML labels placed by `anchors`.

- [ ] **Step 1: Write the failing tests:**
  - unit: the front view has head, screen and slot anchors on the axis (±1 unit); the anchors run head < screen < slot < base down the page; `explode: 1` lifts the head away from the body; all anchors lie inside the viewBox; no `NaN` in any path.
  - e2e `test("Included shows Astro pulled apart, its parts named in their words")`: `#included .xr-astro` exists and is aria-hidden; its four callouts read the four labels.
  - e2e `test("a drawing draws itself in once it's on screen")`: scroll to `#included`; within 3 s the computed `stroke-dashoffset` of its paths is 0.
  - e2e `test("each step has its drawing")`: `#steps .xr-astro` count is 4.
  - e2e `test("reduced motion shows the drawings already drawn")`: on calm, the dashoffset is 0 at once.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** Night drawings use bone lines (`--fg`); paper drawings use ink lines. No CSS filters.
- [ ] **Step 4: Run, expect PASS**; the robot looks unchanged (GPU screenshot of the hero before and after the move).

### Task 4: The X-ray view: button, sheet and page

**Files:** Create `src/components/shell/Xray.tsx` (button, sheet frame, section bar, Esc, button sizes), `src/lib/xrayMode.ts` (`setXray(on)`, `useXray()`: toggles `html.xray`, sets `rig.xray`). Modify `src/components/shell/PageShell.tsx` (mount), `src/components/ui/RackTitle.tsx` (`data-spec`), `src/styles/xr.css`. Test: `tests/e2e/xray.spec.ts` (new).

- [ ] **Step 1: Write the failing tests:**
  - `test("the X-RAY button turns the page into a drawing, and Esc brings it back")`: the button "X-ray view" has `aria-pressed=false`; a click gives `html.xray` and `aria-pressed=true`; Esc clears both.
  - `test("in X-ray, headlines show their outline and a spec tag")`: `#oc-t .ui-rack__fill` has visibility hidden and `.ui-rack__out` visible; the `::before` content of `#oc-t` contains "MONA SANS 800".
  - `test("in X-ray, photos turn negative")`: a `.rb img` computed filter contains `invert`.
  - `test("the bar names the section in the middle of the screen")`: scroll to `#occasions` → the bar contains "OCCASIONS".
  - `test("leaving X-ray restores the page")`: after toggling twice, no `invert` filter, and fills are visible.
  - `test("on a phone the X-ray button doesn't cover the Book pill")`: the two bounding boxes don't intersect.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run, expect PASS.**

### Task 5: The X-ray view of the live robot

**Files:** Modify `src/lib/rig.ts` (`xray`), `src/components/astro/AstroScene.tsx` (studio darkens with `live.xray`; part labels via drei `Html`), `src/components/astro/Robot.tsx` (X-ray shader swap, precompiled by an always-present tiny mesh), `src/styles/xr.css` (the still becomes a negative). Test: `tests/e2e/xray.spec.ts` (add).

- [ ] **Step 1: Write the failing tests:**
  - `test("in X-ray the live Astro's parts are named in their words")`: full tier, intro off; toggle X-ray; within 15 s the stage contains the four labels.
  - `test("in X-ray the still Astro turns negative")`: light tier; `.st-canvas__still` computed filter contains `invert`.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** The shader is fresnel rim plus a faint fill, additive, `depthWrite: false`; bloom makes the rim glow. `rig.stage` eases to 0.06 in X-ray.
- [ ] **Step 4: Run, expect PASS**; GPU screenshot of the hero in X-ray.

### Task 6: Verify everything

- [ ] Typecheck, unit, build, full e2e (all pass, skips by design).
- [ ] GPU screenshots, desktop and phone: each plate and seam; the drawings mid-draw and drawn; X-ray on the hero, Occasions, Included and Book.
- [ ] `jank.mjs` on the local build ×3 (≤ 3 frames over 20 ms); `idle.mjs` on a night section; `opening.mjs` when the GPU is otherwise idle.

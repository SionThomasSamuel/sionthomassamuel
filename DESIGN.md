---
name: Sion Thomas Samuel — Obsidian Monograph
description: Deep volcanic obsidian and brushed champagne-gold interactive 3D portfolio monograph uniting editorial serif typography, architectural sculpture, and precision interactive instruments.
colors:
  background: "#050507"
  surface: "#0A0A0E"
  card: "#0F0F14"
  secondary: "#15151B"
  accent: "#18181F"
  foreground: "#F6F4EF"
  primary: "#E2C07D"
  champagne-soft: "#F2DDB1"
  champagne-deep: "#BFA05F"
  smoked-bronze: "#A88754"
  platinum: "#D8DFE8"
  copper: "#C98E6C"
  muted-foreground: "#B6B3AC"
  faint: "#8F8C85"
  destructive: "#D9655E"
  xray-cyan: "#67E8F9"
  xray-edge: "#38BDF8"
typography:
  display:
    fontFamily: "Cormorant Garamond, Cormorant Fallback, Georgia, serif"
    fontSize: "clamp(2.85rem, 5.9vw, 6rem)"
    fontWeight: 600
    lineHeight: 0.9
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Cormorant Garamond, Cormorant Fallback, Georgia, serif"
    fontSize: "clamp(2rem, 4.2vw, 3.75rem)"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, system-ui, sans-serif"
    fontSize: "clamp(1.125rem, 1.5vw, 1.375rem)"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.72
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono, JetBrains Fallback, ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.18em"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "9999px"
spacing:
  gutter-x: "clamp(1rem, 3.6vw, 4rem)"
  section-py: "clamp(4rem, 7.5vw, 8rem)"
  heading-mb: "clamp(2.25rem, 4.5vw, 4.25rem)"
  card-pad: "clamp(1.5rem, 2.5vw, 2.25rem)"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
    rounded: "{rounded.pill}"
    padding: "10px 24px"
  button-primary-hover:
    backgroundColor: "{colors.champagne-soft}"
    textColor: "{colors.background}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.foreground}"
    rounded: "{rounded.pill}"
    padding: "10px 24px"
  button-secondary-hover:
    textColor: "{colors.champagne-soft}"
  card-surface:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-pad}"
  nav-pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.pill}"
    padding: "6px 10px"
---

# Design System: Sion Thomas Samuel — Obsidian Monograph

## Overview

**Creative North Star: "The Obsidian Monograph"**

This portfolio operates primarily in **Experience** mode—the artifact and spatial atmosphere lead while interface chrome recedes—supported by **Read** restraint inside biographies, case studies, and the Thriller Novel prologue modal, and **Operate** precision inside the Stockfish chessboard and Command Index (`Cmd/Ctrl+K`).

Imagine a museum vitrine lit after hours: deep volcanic obsidian velvet absorbs excess light, architectural louvers sculpted in dark titanium catch narrow bands of brushed champagne key light, and engraved warm alabaster serif typography rests effortlessly on the surface without wireframe grid noise, neon glow halos, or spinning circular gadgets. Every surface earns its elevation once through either a crisp hairline or a soft directional shadow, never both stacked decoratively.

The design strictly rejects generic dark-mode clichés: no purple-on-dark gradients, no `Plus Jakarta Sans` / `Inter` / `Geist` sameness, no gradient keyword fills (`background-clip: text`), no decorative two-axis CSS wallpaper grids or perspective grid floors, no bounce/elastic easing, no pulsing pill badges above headlines, and **zero** 3D orbital astrolabes, spinning circular ring gadgets, or floating circular medal widgets anywhere in the Preloader, header, or section stages.

**Key Characteristics:**
- Velvet obsidian void (`#050507`) with subtle temperature shifts across chapters (`champagne` → `platinum` → `bronze` → `copper`).
- High-contrast editorial pairing: **Cormorant Garamond** literary display serif + **Schibsted Grotesk** crisp neo-grotesque body/UI + **JetBrains Mono** strictly for chapter indices, coordinates, tabular telemetry, and keyboard hints.
- Single-canvas native **React Three Fiber + Three.js + custom GLSL** sculpture (GPU-morphed architectural louvers, sculpted topographic contour relief, traced extruded `monogramContours` relief in Ch. 01, procedural PMREM softbox reflections, restrained optical post-pass). **Spline MCP is unavailable in this environment; no `.splinecode` assets are used or fabricated.**
- Exponential deceleration motion (`cubic-bezier(0.16, 1, 0.3, 1)`), 6-second architectural Preloader curtain with Skip & reduced-motion fallback, and calm GPU discipline (bounded DPR ≤ 1.5 with sustained-interval adaptive sampling).

## Colors

A restrained obsidian-and-precious-metal palette where warm alabaster carries readability and brushed champagne marks focal hierarchy without flooding surfaces.

### Primary & Metallic Accents
- **Brushed Champagne Gold** (`#E2C07D` / `--primary`, `--champagne`, `--gold`): Primary interactive accent, active indicators, key typographic numerals, and WebGL metallic sheen (contrast ~11.4:1 on `#050507`).
- **Highlight Brass** (`#F2DDB1` / `--champagne-soft`): Hover highlights, secondary display emphasis word (`Samuel`), and specular grazing glints.
- **Antique Engraved Gold** (`#BFA05F` / `--champagne-deep`): Pressed states, subtle hairline fades, and recessed metallic edges.
- **Smoked Architectural Bronze** (`#A88754` / `--smoked-bronze`, `--orange`): Chapters 05–06 (`Chess`, `Leadership`) ambient temperature and warm metallic secondary shader tint.
- **Brushed Platinum** (`#D8DFE8` / `--platinum`, `--cyan`): Chapters 03–04 (`Achievements`, `Olympiads`) ambient temperature and cool rim reflection in the 3D scene.
- **Midnight Copper** (`#C98E6C` / `--copper`): Chapters 07–08 (`Beyond Academics`, `Future Projects`) ambient warmth.
- **Warm Pewter Sand** (`#C7B293` / `--purple`): Legacy `--purple` semantic slot re-harmonized to neutral warm sand—**never violet/purple**.

### Neutral Surfaces & Text
- **Velvet Obsidian** (`#050507` / `--background`): Page void, 3D fog/clear floor, HTML/body base.
- **Deep Slate Obsidian** (`#0A0A0E` / `--surface`): Floating nav pill base, subtle tonal bands, marquee strip.
- **Smoked Obsidian Plate** (`#0F0F14` / `--card`, `--popover`): Quiet elevated card/modal surfaces.
- **Warm Gallery Alabaster** (`#F6F4EF` / `--foreground`): Primary display and UI text (~17.6:1 contrast on `#050507`).
- **Warm Stone Grey** (`#B6B3AC` / `--muted-foreground`): Body copy and secondary labels (~9.4:1 contrast on `#050507`).
- **Engraved Ash** (`#8F8C85` / `--faint`): Quiet tertiary metadata, inactive indices, kbd hints (~6.0:1 contrast on `#050507`, ~5.6:1 on `#0F0F14`—WCAG AA safe).
- **Hairline White** (`rgba(246, 244, 239, 0.085)` / `--border`): Default subtle architectural divider.

### Functional / Mode-Gated Accents
- **Alert Vermilion** (`#D9655E` / `--destructive`): Check-king alerts and destructive validation states only.
- **Surgical Telemetry Cyan** (`#67E8F9` / `--xray-cyan`, `#38BDF8` / `--xray-edge`): Strictly gated behind the hidden **X-Ray Blueprint Mode** (`html[data-xray="true"]`, toggled via `X` key or Command Index). Never leaks into the default editorial view.

### Semantic Token Preservation Rules
- **The WebGL Token Rule.** WebGL shaders and materials resolve `--background`, `--champagne`, `--smoked-bronze`, `--foreground`, `--platinum`, `--copper`, `--xray-cyan`, and `--xray-edge` via `tokenColor()` once on mount/mood change (cached—never inside `useRef()` initializers or `useFrame`).
- **The Linear Color Rule.** Raw GLSL shaders convert or receive already-linear `THREE.Color` uniforms before lighting/fog math and before `#include <colorspace_fragment>`, preventing milky slate washout on `#050507` obsidian.
- **The Legacy Slot Rule.** Keep `--green`, `--purple`, `--cyan`, `--gold`, `--orange`, `--brand-paper`, and `--brand-ink` defined so `toneVar()` in `shared.tsx` never breaks, mapped strictly into the champagne/sand/platinum/bronze family.

## Typography

**Display & Headline Font:** `Cormorant Garamond` (weights `500`, `600`, `700`, roman & italic) — literary, sculpted serif carrying gravitas across chapters, thriller prose, and chess commentary. Metric-matched `"Cormorant Fallback"` prevents CLS.

**Body & UI Font:** `Schibsted Grotesk` (weights `400`, `500`, `600`, `700`) — crisp, neo-grotesque clarity replacing the overused `Plus Jakarta Sans`. Metric-matched `"Schibsted Fallback"` prevents CLS.

**Label / Data / Code Font:** `JetBrains Mono` (weights `400`, `500`, `600`) — reserved strictly for chapter sequence indices (`01`–`08`), board coordinates, rating telemetry, tabular counts, and keyboard shortcuts (`⌘K`). Metric-matched `"JetBrains Fallback"` prevents CLS.

### Hierarchy
- **Hero Display (`h1`)** (`600`, `clamp(2.85rem, 5.9vw, 6rem)`, line-height `0.89–0.92`, tracking `-0.025em`, `text-wrap: balance`): Exactly one `<h1>` per page (`"Sion Thomas Samuel"`). Word 1 alabaster, Word 2 italic outlined hairline stroke, Word 3 solid Highlight Brass (`#F2DDB1`)—**never gradient-clipped**.
- **Section Headline (`h2`)** (`600`, `clamp(2rem, 4.2vw, 3.75rem)`, line-height `1.04`, tracking `-0.02em`, `text-wrap: balance`): Generous top breathing room above the heading (`margin-top > margin-bottom`), accompanied by its functional chapter sequence number (`02`–`08`).
- **Component Title (`h3` / `h4`)** (`600`, `Schibsted Grotesk`, `clamp(1.0625rem, 1.4vw, 1.35rem)`, line-height `1.25`, tracking `-0.015em`).
- **Body Prose** (`400`/`300`, `Schibsted Grotesk`, `0.95rem–1.05rem`, line-height `1.70–1.78`, measure capped at `65ch–72ch`, `text-wrap: pretty`).
- **Chapter Indices & Telemetry Labels** (`500`, `JetBrains Mono`, `0.6875rem` / `11px` standard floor, uppercase, tracking `0.16em–0.24em`, `font-variant-numeric: tabular-nums`). Avoid sub-`10px` UI text; only ultra-sparse engraved board coords may use `10px`.
- **Browser Surface Polish:** Custom warm champagne `::selection` (`rgba(226, 192, 125, 0.28)` / `#F6F4EF`), thin `#050507` / muted-brass scrollbar, crisp `1.5px` `#E2C07D` `:focus-visible` outline (`offset: 3px`), `text-underline-offset: 4px`.

## Layout

- **Fluid Container:** `--container-max: min(92vw, 1380px)`, `--gutter-x: clamp(1rem, 3.6vw, 4rem)`. Responsive seamlessly from `360px` mobile to `1920px+` ultrawide.
- **Vertical Rhythm:** `--section-py: clamp(4rem, 7.5vw, 8rem)`, `--heading-mb: clamp(2.25rem, 4.5vw, 4.25rem)`. Generous negative space lets the background WebGL architectural sculpture breathe cleanly along flanks and open corridors.
- **Hero Stage Composition:** Full `min-h-[100svh]` viewport (`100vh` clearance on `1024px+` short laptops `max-height: 800px`) with a left-dominant typography stage (max `48rem`) leaving the right ~45% clear for the Chapter 01 sculpted obsidian louver horizon and traced extruded STS monogram relief. Bottom edge hosts an unboxed 4-column hairline proof ledger (`border-t` only, zero card boxes).
- **Asymmetric Editorial Grids:**
  - `About`: 5-col unboxed prose + 3-pillar hairline tab strip (left) | 7-col exhibition `ProjectShowcase` (right) → full-width 4-stage hairline `PipelineVisualizer` below.
  - `Achievements` & `Leadership`: Sticky scroll-pinned architectural stages on desktop (`lg+`), collapsing cleanly to natural stacked flow on mobile (`<1024px`) and under `prefers-reduced-motion: reduce`.
  - `Chess`: Split opposing composition placing live telemetry ledger & tournament list alongside the interactive chessboard (never trapping mobile vertical scroll).
- **Background Surface Cleanliness:** No fixed `.arch-grid-overlay`, no `.atmo-grid` 80px wallpaper grid, and no `.atmo-horizon-floor` CSS perspective grid in default mode. Only pure volumetric chapter ambient washes, left-column reading vignette, and the live WebGL canvas behind content.

## Elevation & Depth

**Philosophy: Recessed Obsidian Plates & Directional Soft Shadows — Zero Neon Halos.**

- **Layer 0 (Canvas Void):** `#050507` + pure radial chapter lighting moods (`champagne`, `platinum`, `bronze`, `copper`) + single WebGL `<Canvas>`.
- **Layer 1 (Open Editorial Flow):** Typography, hairline rules (`1px solid rgba(246, 244, 239, 0.085)`), ledgers, and unboxed stat strips resting directly on the canvas void.
- **Layer 2 (Obsidian Plates):** Translucent smoked obsidian (`rgba(10, 10, 14, 0.88)`) for showcases, interactive board frame, and drum/cube faces—**zero heavy `backdrop-filter` blur over WebGL** on inline cards so 60/120fps compositing stays razor sharp.
- **Layer 3 (Floating Chrome & Modals):** Fixed top nav pill, mobile drawer, Command Index (`⌘K`), and Prologue Reader modal may apply crisp `backdrop-filter: blur(18px) saturate(140%)` strictly because they float directly over scrolled prose.

**Shadow Vocabulary:**
- Plate ambient (rest): `0 24px 48px -22px rgba(0, 0, 0, 0.85)` (declare elevation cleanly: soft neutral hairline *or* directional shadow, never bright 1px borders wrapped in colored outer glows).
- Plate hover lift: border shifts subtly to `rgba(226, 192, 125, 0.42)`, `transform: translate3d(0, -2px, 0)`.
- Primary button lift: `0 12px 24px -10px rgba(0, 0, 0, 0.72)`.

### 3D Scene, Lighting, Material & GLSL Shader Direction
- **Single Canvas (`World.tsx`):** Three progressive stages (`TerrainMapLayer` → `WarpTunnelLayer` → `AtmosphereEngineLayer`) + GPU-morphed `ChapterWorldGroups` + `VelocityPostFx`.
- **Procedural Studio IBL (`StudioEnvironmentRig`):** Pure Three.js `PMREMGenerator` baking architectural softbox strips (overhead warm champagne key, alabaster fill, cool platinum rim) using token-resolved colors. Zero external HDR fetches.
- **Hero Relief & Architectural Louvers (`ChapterWorldGroups.tsx`):**
  - Sculpted tapered dark-titanium louvers morphing smoothly on the GPU across Chapters `01`–`08`. Normals corrected for non-uniform instance scale (`normal / max(scl, 0.001)`). Linear obsidian & anisotropic brushed-champagne BRDF highlights with soft exponential depth fog matched to `--background`.
  - Subtle **traced 3D extruded STS monogram** built exclusively from `monogramContours` (`src/data/monogram.ts` — contour outer + hole) positioned on Chapter 01's right flank, softly catching studio softbox light and receding smoothly as scroll enters Chapter 02. Zero circular backings, zero rings, zero duplication inside `<Hero>` DOM.
- **Topographic Relief (`TerrainMapLayer.tsx`):** Soft sculptural elevation contour waves & quiet meridian ridges rather than loud wireframe synthwave grids; dissolves cleanly into obsidian toward edges and dims behind Hero reading copy.
- **Instanced Portal Gates (`WarpTunnelLayer.tsx`):** Batch/instance the 6 parted architectural monolith gates (~4 draw calls instead of ~48) with chamfered obsidian shafts and restrained champagne edge trim.
- **Optical Post-Pass (`VelocityPostFx.tsx`):** Zero radial pinwheel spokes! Replace `sin(angle * 24.0)` with subtle directional velocity edge chromatic sheen, soft obsidian cinema vignette, luminance-aware 35mm film grain (`~0.022`), soft champagne click/double-click light bloom, and mode-gated cyan X-Ray HUD brackets/scan line. Properly handles linear/sRGB output.
- **Performance & Diagnostics:** Rolling-window adaptive DPR sampler (step down only after sustained >28ms frame averages, step up cautiously after <14ms windows; bounded `[1, 1.5]`), complete geometry/material/render-target disposal on unmount, pause on hidden/offscreen/reduced-motion, dev-only `data-graphics`, `data-rotation`, and `data-shock`.

## Shapes

- **Cards / Showcase Plates:** `rounded-2xl` (`16px`), crisp `1px` warm hairline borders.
- **Inner Wells / Controls / Tabs:** `rounded-lg` (`8px`) to `rounded-xl` (`12px`).
- **Small Actions / Floating Nav Pill / Micro-HUD:** `rounded-full` (`9999px`).
- **Leadership Plinth:** Chamfered octagonal architectural square plinth (`.plinth-pedestal` via `clip-path`) — strictly replacing any circular turntable ring.

## Components

- **Preloader (6.0s Architectural Curtain):** Quiet velvet obsidian screen with bare official `<BrandMark decorative />` framed by vertical brass aperture rules, live `01`→`08` chapter cadence ticker, solid `#F6F4EF` display serif `profile.name`, ultra-thin bottom champagne `scaleX` progress bar + tabular `00`→`100%` serif counter, accessible `"Skip to site"` button, Escape dismissal, static reduced-motion state, and upward curtain reveal (`INTRO_EXIT_MS`). Zero gimbal rings, zero circular SVG dials, zero floating shards or medallions. `RevealFlash` renders a refined anamorphic horizontal optical sweep (preserving `.reveal-flash-layer` & `.reveal-flash-bolts` test selectors).
- **Floating Navigation & Waypoint Rail:** Compact single-line top floating pill with one `<BrandMark />`, chapter indices `01`–`08`, real icon links (`GitHub`, `Chess.com`, `Lichess`, `World Chess` only), `⌘K` index trigger, and mobile drawer. Desktop right-edge waypoint rail stays quiet (`opacity: 0.24` on Home, brightening on hover/scroll).
- **Buttons:** Primary solid brushed champagne pill (`#E2C07D` bg, `#050507` text, hover `#F2DDB1`). Secondary hairline ghost pill (`transparent` bg, `rgba(246,244,239,0.2)` border, hover brass border + `#F2DDB1` text). Minimum `40px` height (`44px` on touch controls).
- **Interactive Chessboard (`ChessBoard.tsx` / `ChessBoard3D.tsx`):** Honed obsidian & warm walnut/sand bevel board with engraved `10px+` coordinates, clear selected/legal/check cues, Stockfish evaluation meter, accessible keyboard focus, and `touch-pan-y` mobile scroll safety on the 3D isometric stage (zero scroll trapping).
- **Project Showcase & Case Studies:** Open border-aligned framing with `Capture` default / `Live` toggle, crisp `tabular-nums` metrics, real links only, and expandable dialog preview.
- **Leadership Cube & Achievement Drum:** Scroll-pinned architectural instruments on desktop collapsing cleanly to readable static cards under reduced motion and mobile. No circular rings.
- **Prologue Reader Modal & Redacted Margin Notes:** Calm literary `65ch–68ch` reading column, Cormorant Garamond drop-cap, Escape/focus handling, accessible keyboard-activatable ink-veil margin notes.
- **Command Palette (`⌘K`):** Fast dark-obsidian modal indexing chapters, Stockfish free play, all 5 puzzles, prologue reader, favicon downloads, X-Ray toggle, SFX toggle, and real external profiles.
- **Marquee:** Calm horizontal serif typographic strip separated by minimal geometric hairline diamonds (zero Unicode chess emojis), pausing on hover, offscreen, and reduced motion.

## Do's and Don'ts

### Do:
- **Do** use `Cormorant Garamond` for display/headlines, `Schibsted Grotesk` for body/UI, and `JetBrains Mono` strictly for indices, tabular telemetry, coordinates, and keyboard hints.
- **Do** enforce exponential deceleration (`cubic-bezier(0.16, 1, 0.3, 1)` or `cubic-bezier(0.22, 1, 0.36, 1)`) for every UI transition and CSS keyframe.
- **Do** resolve Three.js scene colors from CSS custom properties once on mount/mood shift and perform shader lighting/fog math in linear space before `#include <colorspace_fragment>`.
- **Do** trace 3D monogram geometry exclusively from `src/data/monogram.ts` (`monogramContours`) and render 2D branding exclusively via `BrandMark`.
- **Do** keep `font-size >= 11px` for readable labels/controls (`10px` floor only on engraved board coords/kbd hints) and contrast `>= 4.5:1` on all body/muted/faint copy.
- **Do** honor `prefers-reduced-motion: reduce`, hidden/offscreen pausing, `ClientOnly` WebGL lazy loading, and the exact 6-second Preloader duration with Skip.

### Don't:
- **Don't** add 3D orbital astrolabes, spinning circular ring gadgets, circular SVG dial ticks, orbiting diamond shards, or floating circular medal widgets anywhere in the Preloader, header, or sections.
- **Don't** use `Plus Jakarta Sans`, `Inter`, `Geist`, `Roboto`, or `Space Grotesk`.
- **Don't** use gradient text (`background-clip: text`), purple-on-dark palettes, colored glowing outer borders, pulsing dot pill badges above headlines, or decorative `backdrop-filter` blur stacked across inline WebGL cards.
- **Don't** render decorative fixed two-axis wallpaper grids (`.atmo-grid`, `.atmo-horizon-floor`, `.arch-grid-overlay`) outside the explicit `X`-key X-Ray CAD blueprint inspector.
- **Don't** use bounce/elastic easing (`cubic-bezier(..., >1, ...)`), Unicode emoji glyphs as icons, or over-nested card-inside-card boxes.
- **Don't** invent placeholder URLs, factual claims, or `.splinecode` URLs. Never rewrite Lovable-connected git history.

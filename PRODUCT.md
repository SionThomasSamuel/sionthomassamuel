# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary audience (inferred from portfolio metadata, `/llms.txt` alternate link, and site copy because this run has no interactive interview channel):
- Hackathon judges, collaborators, engineering peers, and technical reviewers evaluating Sion Thomas Samuel's shipped software (ClauseGuard, Chess.com Club Software), backend engineering fundamentals, and multi-agent development workflow.
- Chess organizers, club admins, and tournament peers verifying his FIDE Arena Candidate Master (ACM) title, live/fallback platform ratings, 917 recorded tournaments, and podium results.
- Educators, olympiad/MUN coordinators, and future readers exploring his academic awards, leadership track record, and upcoming Thriller Novel & Chessable compendium.

Secondary audience:
- Screen-reader users, search engines, and AI crawlers consuming semantic HTML, Schema.org JSON-LD, `/sitemap.xml`, and `/llms.txt` without executing WebGL.

## Product Purpose

Personal portfolio and interactive monograph for **Sion Thomas Samuel** (Hyderabad, India): *"Building with technology. Thinking through strategy. Leading communities."* It presents verified achievements across AI/software development, competitive chess, academic olympiads, community leadership, and extracurriculars, alongside live interactive experiences (playable chessboard with Stockfish engine/puzzles, ClauseGuard preview, 4-stage multi-agent pipeline visualizer, interactive leadership dossier, and an original Thriller Novel prologue reader).

Success means a visitor can verify every real credential, interact with the flagship projects and chessboard, and navigate directly to any real external profile within seconds—whether or not WebGL, audio, or full motion is enabled.

## Positioning

A single-author personal showcase combining four verifiable disciplines under one roof: shipping AI backend software (1st Place at HridhAi Hackathon 2026 via FastAPI + SQLite RAG), high-volume competitive chess (official FIDE ACM with 11,700+ online games and 917 tournaments), scalable community building (co-founding FTJL across 60+ clubs, growing The Codex 0 → 208 members in under 3 months), and national/international olympiad performance (LogiQuids 89th of 75,467 finalists, ISOCSEA Silver & Bronze).

## Operating Context

- Single-page TanStack Start (React 19 + TypeScript + Vite + Tailwind CSS v4 + Three.js / React Three Fiber) portfolio with SSR HTML output, connected to **Lovable** (published git history must never be rewritten).
- Canonical production origin: `https://sionthomassamuel.vercel.app/` (with `/sitemap.xml`, `/robots.txt`, and `/llms.txt`).
- Chess.com and Lichess Rapid ratings fetch live client-side (via `/api/chess-ratings` proxy with direct public API fallback); FIDE Online Arena ratings are manually maintained in `src/data/chessTelemetry.ts` because World Chess / FOA exposes no public rating API.
- **Spline MCP status (documented honestly):** `.agents/mcp_config.json` and `~/.gemini/config/mcp_config.json` currently reference `"spline": { "serverUrl": "https://spline.design" }`, which is a public website URL rather than a live MCP endpoint. No Spline MCP tools or `.splinecode` assets exist in this environment; all 3D surfaces run natively on Three.js, React Three Fiber, and custom GLSL.

## Capabilities and Constraints

- **Single source of truth:** All achievements, stats, projects, timeline entries, leadership roles, chess results, future projects, and external URLs live exclusively in `src/data/portfolio.ts` and `src/data/chessTelemetry.ts`. Components render data; facts and URLs are never invented or hardcoded in UI.
- **Real links only:** Social and repository links render strictly when a non-empty real URL exists. Never add placeholder or fake `.splinecode` URLs.
- **Branding integrity:** Production identity always uses the original official asset in `src/data/branding.ts` through `BrandMark`. 3D monogram geometry is built exclusively from the traced contours in `src/data/monogram.ts`—never hand-designed. Legacy concept SVGs (`A`–`D` in `branding.ts`) are not production marks.
- **Timed 6-second intro:** Initial `Preloader` runs a full 6,000 ms (`INTRO_DURATION_MS`) sequence from hydration independent of asset readiness, with an accessible Skip control (`"Skip to site"`), Escape key dismissal, and static reduced-motion fallback. Anchor navigation (`#about`, `#chess`, etc.) and repeat session visits never replay it. WebGL mounting defers until the intro completes.
- **Graphics & performance contract:**
  - Single WebGL `<Canvas>` mounted lazily behind `ClientOnly`, preserving full SSR portfolio content and `BrandMark` fallback if WebGL fails or is disabled.
  - Zero external HDR fetches and zero unverified CDN 3D assets.
  - Every WebGL surface sets `data-scene-ready` on its first drawn frame.
  - Animation state lives in refs (zero per-frame React re-renders), bounded DPR (capped at `1.5`), sustained-interval load sampling before changing DPR, and immediate pause when hidden/offscreen or under reduced motion.
  - Development-only diagnostics (`data-graphics`, `data-rotation`, `data-shock`) exposed only when `import.meta.env.DEV` is true.
  - **No `@react-three/postprocessing` installed** (native Three.js + custom GLSL + procedural PMREM lighting only; no new npm packages required).
- **Explicit owner ban:** Never add 3D orbital astrolabes, spinning circular ring gadgets, or floating circular medal widgets onto headers, preloader, or section stages.
- **SEO & hydration invariants:** Preserve `suppressHydrationWarning` on `html` and `body`, canonical URL, `/sitemap.xml`, `/llms.txt`, both Google site verification meta tags, single `<h1>` (`"Sion Thomas Samuel"`), and Schema.org JSON-LD.

## Brand Commitments

- **Name:** Sion Thomas Samuel
- **Location:** Hyderabad, India
- **Tagline (from `src/data/branding.ts`):** `BUILD • COMPETE • LEAD`
- **Primary Statement:** "Building with technology. Thinking through strategy. Leading communities."
- **Official Assets:**
  - `src/data/branding.ts` → `/sion-official-logo.svg` (rendered inline via `src/components/branding/BrandMark.tsx`)
  - `src/data/monogram.ts` → exact pixel-boundary traced contours (`monogramContours`)
  - Favicons/downloads: `/brand-favicon.svg`, `/brand-icon.png`, `/sion-favicon-pfp.png`
  - Project capture: `src/assets/clauseguard-workspace.png.asset.json` / `/clauseguard-preview.svg`

## Evidence on Hand

Verified entries from `src/data/portfolio.ts` and `src/data/chessTelemetry.ts` (absences must not be fabricated):
- **Flagship Projects:**
  - **ClauseGuard** (`https://tncscan.pages.dev/`, repo `https://github.com/SionThomasSamuel/hackathon-2026`): 1st Place, hridhAI Hackathon 2026 (partnered with Microsoft and The Garage), FastAPI + SQLite RAG backend, ₹50,000 winning 4-member team prize.
  - **Chess.com Club Software** (`https://github.com/Samuel-Thomas-Sion`): adopted by 18 club clients in the first 48 hours; 2 core automation suites; paused to prioritise academics.
- **Hero Proof Stats:** ₹50K hackathon prize (4-member team), 208 Codex members (<3 months), 11,700+ online games (Chess.com & Lichess), 89th LogiQuids final-round rank (of 75,467 finalists, 2024; advanced from 240,724 round-1 participants).
- **Olympiads:** SOF Class Topper & Medal of Excellence (NSO Grade 5, IEO Grade 6, ICSO Grade 7), LogiQuids 2024 (89th / 75,467, Top 0.12%), ISOCSEA Bronze (2024) & Silver (2025).
- **Chess:** FIDE Arena Candidate Master (ACM) — FOA Rapid 1305 / Blitz 1184 (manually updated), Chess.com Rapid fallback 1316, Lichess Rapid fallback 1477, 2,450+ Lichess Arena points, 60+ Chess.com tournament podiums, 917 tournaments (17 World Chess, 134 Chess.com, 766 Lichess), 19 detailed result rows including Brilliant Trophy Junior (2× Winner, 1× Runner-up), Awards URL `https://www.chess.com/member/codex-ss/awards`.
- **Leadership:** Four Trials of June League (Co-founder, 60+ clubs), Chess.com Clubs (Leader & Coordinator, 19 clubs, ~50–1,404 members), The Codex (Founder, 0 → 208 members in <3 months), Model UN (Bloc Leader, South Africa WHO, 9th / 72 delegates).
- **Beyond Academics:** Diplomathon (2 conferences), Basketball (My Home Vihanga championship team), Graphic Design Contest (2nd Place team), Kautuka Science Exhibition (capillary action), Youth Parliament (selected via interviews).
- **Future Projects:** Original Thriller Novel (in writing, Ch. 4 as of 13 Dec 2026, expected end 2027, prologue modal included), Chessable 2000 Chess Tactics Compendium (4 tiers × 500 puzzles, upcoming), Meta Full Stack Developer Certificate on Coursera (1/10 completed, paused till summer holidays), Road to AFM on FIDE Online Arena (0/2 prerequisites: 1400+ rating, 50 games above 1400; expected April 2027).
- **Verified Social Profiles (only URLs rendered):** Chess.com (`codex-ss`), GitHub (`Samuel-Thomas-Sion`), Lichess (`Sion_Thomas`), World Chess (`sionthomassamuel`), Chessable (`TheMysticalAvenger`).
- **Explicit Absences (do not invent):** No email address, phone number, LinkedIn, X/Twitter, resume PDF, client testimonials, pricing, or `.splinecode` URLs.

## Product Principles

1. **Content survives graphics:** Every fact, project link, chess control, and reading experience remains fully usable in SSR HTML when WebGL, animations, or external APIs are unavailable.
2. **One verifiable source of truth:** UI never duplicates or fabricates claims outside `src/data/portfolio.ts` and `src/data/chessTelemetry.ts`.
3. **Calm precision over ornament:** Navigation, preloader, and sections stay editorial and restrained; interaction feedback earns its place without blocking reading or scrolling.
4. **Honest instrumentation:** Live ratings disclose fallback vs live state; manually updated FIDE stats are labeled; unconfigured integrations (like Spline MCP) are stated plainly.

## Accessibility & Inclusion

- Semantic landmark structure with exactly one `<h1>` (`"Sion Thomas Samuel"`), skip link to `#about`, logical heading hierarchy, and full keyboard operation (`1–8` chapter jumps, `Cmd/Ctrl+K` Command Index, Escape to dismiss modals/preloader, Arrow keys across tablists, drums, cube, and pipeline).
- Strict `prefers-reduced-motion: reduce` support shared via `MotionProvider` (static BrandMark fallback, disabled WebGL camera/shader animation, non-pinned flat reading flow, immediate reveals, paused marquees).
- WCAG AA contrast (≥4.5:1 body/secondary/faint text, ≥3:1 large display text) against obsidian surfaces.
- Mobile touch ergonomics from 360px up; interactive 3D chessboard must allow vertical page scrolling without scroll trapping.

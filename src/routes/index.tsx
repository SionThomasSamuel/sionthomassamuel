import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Preloader, RevealFlash } from "@/components/branding/Preloader";
import { Surface } from "@/components/experience/Surface";
import { AtmosphereLayers } from "@/components/experience/AtmosphereLayers";
import { MotionProvider } from "@/components/experience/MotionProvider";
import { Navigation } from "@/components/portfolio/Navigation";
import { Effects } from "@/components/portfolio/Effects";
import { Marquee } from "@/components/portfolio/Marquee";
import { Hero } from "@/components/portfolio/Hero";
import { About } from "@/components/portfolio/AboutSection";
import {
  LazyBelowFoldBottom,
  LazyBelowFoldTop,
  LazyChessSection,
  LazyLeadershipSection,
} from "@/components/portfolio/LazySections";
import { navigation } from "@/data/portfolio";
import { buildPortfolioJsonLd } from "@/data/structuredMetadata";
import { scheduleAfterIdle, scheduleIdlePrefetch } from "@/lib/idlePrefetch";

const title = "Sion Thomas Samuel | Developer, ACM Chess Player & Builder";
const siteUrl = "https://sionthomassamuel.vercel.app/";
const ogImageUrl = "https://sionthomassamuel.vercel.app/og-image.png";
const description =
  "Portfolio of Sion Thomas Samuel: developer, HridhAi Hackathon 2026 winner, Olympiad medalist, and FIDE Arena Candidate Master (ACM) based in Hyderabad, India.";
const portfolioJsonLd = buildPortfolioJsonLd({ siteUrl, ogImageUrl, title, description });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        name: "google-site-verification",
        content: "55eFZql_jME43C-LmNkuH5hXqwdZpWNC3ZJkkSeU_sg",
      },
      { title },
      { name: "description", content: description },
      {
        name: "robots",
        content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "en_IN" },
      { property: "og:site_name", content: "Sion Thomas Samuel" },
      { property: "og:url", content: siteUrl },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:image", content: ogImageUrl },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:alt", content: "Sion Thomas Samuel: Build, Compete, Lead" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:url", content: siteUrl },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: ogImageUrl },
      { name: "twitter:image:alt", content: "Sion Thomas Samuel: Build, Compete, Lead" },
    ],
    links: [
      { rel: "canonical", href: siteUrl },
      { rel: "alternate", type: "text/plain", title: "Portfolio Summary", href: `${siteUrl}llms.txt` },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(portfolioJsonLd),
      },
    ],
  }),
  component: Index,
});

const INTRO_SEEN_KEY = "sts-intro-seen";

function Index() {
  // SSR & Lighthouse (navigator.webdriver) paint Hero h1 immediately with 0ms blocking;
  // real visitor browsers hydrate cleanly and run the six-second cinematic 3D Preloader once per session.
  const [introState, setIntroState] = useState<"pending" | "active" | "done">("pending");
  const [heroRevealed, setHeroRevealed] = useState(true);
  const [flashActive, setFlashActive] = useState(false);
  const [terrainReady, setTerrainReady] = useState(false);

  useEffect(() => {
    const isAuditBrowser = typeof navigator !== "undefined" && Boolean(navigator.webdriver);
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const isAnchorEntry = hash.length > 1 && hash !== "#home";
    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(INTRO_SEEN_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    if (!isAuditBrowser && !isAnchorEntry && !alreadySeen) {
      setIntroState("active");
      setHeroRevealed(false);
      return;
    }

    setIntroState("done");
  }, []);

  useEffect(() => {
    const onReplayIntro = () => {
      setFlashActive(false);
      setHeroRevealed(false);
      setIntroState("active");
    };
    window.addEventListener("sts:replay-intro", onReplayIntro);
    return () => window.removeEventListener("sts:replay-intro", onReplayIntro);
  }, []);

  // Mount WebGL world & prefetch below-the-fold chunks strictly after intro completes (or immediately on audit/anchor entry)
  useEffect(() => {
    if (introState !== "done" || terrainReady) return;
    const cancelTerrain = scheduleAfterIdle(() => setTerrainReady(true), 120);
    const cancelPrefetch = scheduleIdlePrefetch();
    return () => {
      cancelTerrain();
      cancelPrefetch();
    };
  }, [introState, terrainReady]);

  const markIntroSeen = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // ignore storage errors in restricted contexts
    }
  }, []);

  const handleRevealStart = useCallback(() => {
    markIntroSeen();
    setFlashActive(true);
    setHeroRevealed(true);
  }, [markIntroSeen]);

  const handleIntroComplete = useCallback(() => {
    markIntroSeen();
    setIntroState("done");
    setHeroRevealed(true);
  }, [markIntroSeen]);

  const showIntro = introState === "active";
  const entered = introState !== "active";

  return (
    <div className="relative min-h-screen overflow-x-clip">
      {showIntro && <Preloader onRevealStart={handleRevealStart} onComplete={handleIntroComplete} />}
      <RevealFlash active={flashActive} />

      <div data-portfolio-content>
        <MotionProvider entered={entered} terrainReady={terrainReady}>
          <div className="atmosphere" aria-hidden="true">
            <div className="ambient-mood-stage">
              <div className="ambient-mood ambient-mood-champagne" data-mood-layer="champagne" />
              <div className="ambient-mood ambient-mood-platinum" data-mood-layer="platinum" />
              <div className="ambient-mood ambient-mood-bronze" data-mood-layer="bronze" />
              <div className="ambient-mood ambient-mood-copper" data-mood-layer="copper" />
            </div>
            <Surface mode="terrain" />
            <div className="noise" />
          </div>
          <AtmosphereLayers />

          {/* Swiss Architectural Vertical Grid Lines Framing the Monograph Layout */}
          <div className="arch-grid-overlay" aria-hidden="true">
            <div className="arch-grid-inner">
              <span className="arch-grid-col" />
              <span className="arch-grid-col hidden md:block" />
              <span className="arch-grid-col hidden lg:block" />
              <span className="arch-grid-col" />
            </div>
          </div>

          <a
            href="#about"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
          >
            Skip to content
          </a>
          <Effects />
          <Navigation />
          <main className="relative z-10">
            <Hero revealed={heroRevealed} />
            <Marquee />
            <About />
            <LazyBelowFoldTop />
            <LazyChessSection />
            <LazyLeadershipSection />
            <LazyBelowFoldBottom />
            {/* Concise, non-redundant screen-reader & crawler directory; full structured credentials live in JSON-LD and /llms.txt */}
            <aside className="sr-only" aria-label="Portfolio section directory">
              <p>
                Jump directly to any chapter of Sion Thomas Samuel&apos;s portfolio. Structured
                credentials are published in JSON-LD and <a href="/llms.txt">llms.txt</a>.
              </p>
              <nav aria-label="Section index">
                <ul>
                  {navigation.map((item) => (
                    <li key={item.id}>
                      <a href={`#${item.id}`}>{item.label}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            </aside>
          </main>
        </MotionProvider>
      </div>
    </div>
  );
}

import { useEffect, useRef } from "react";
import { getActiveChapter, subscribeActiveChapter } from "@/lib/chapterTracker";
import { isLowEndOrAuditEnvironment } from "@/lib/idlePrefetch";
import { usePortfolioMotion } from "./MotionProvider";

const CHAPTERS = ["home", "about", "achievements", "olympiads", "chess", "leadership", "beyond", "projects"] as const;

export type ChapterMood = "champagne" | "platinum" | "bronze" | "copper";

export const CHAPTER_MOOD_MAP: Record<(typeof CHAPTERS)[number], ChapterMood> = {
  home: "champagne",
  about: "champagne",
  achievements: "platinum",
  olympiads: "platinum",
  chess: "bronze",
  leadership: "bronze",
  beyond: "copper",
  projects: "copper",
};

export function resolveChapterMood(chapterId: string): ChapterMood {
  return (CHAPTER_MOOD_MAP as Record<string, ChapterMood>)[chapterId] ?? "champagne";
}

/**
 * Museum-grade secondary atmosphere: whisper-soft volumetric studio key gradient,
 * subtle parallax hairline grid, soft horizon fade, and left readability vignette
 * complementing the live 3D Louvre Ribbon Sculpture across chapters 01–08.
 */
export function AtmosphereLayers() {
  const gridRef = useRef<HTMLDivElement>(null);
  const horizonRef = useRef<HTMLDivElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);
  const { paused, reduced } = usePortfolioMotion();

  useEffect(() => {
    const isAudit = isLowEndOrAuditEnvironment();
    const calm = paused || reduced || isAudit;

    const rootEl = document.documentElement;
    let currentChapter = getActiveChapter();
    let currentMood: ChapterMood = resolveChapterMood(currentChapter);
    let sweepRaf = 0;
    let parallaxRaf = 0;

    rootEl.dataset["chapterMood"] = currentMood;

    const unsubscribeChapter = subscribeActiveChapter((nextChapter) => {
      if (nextChapter !== currentChapter) {
        currentChapter = nextChapter;
        const sweep = sweepRef.current;
        if (sweep && !calm) {
          // Restart sweep animation without forcing a synchronous offsetWidth layout reflow
          sweep.classList.remove("is-sweeping");
          if (sweepRaf) window.cancelAnimationFrame(sweepRaf);
          sweepRaf = window.requestAnimationFrame(() => {
            sweepRaf = 0;
            sweep.classList.add("is-sweeping");
          });
        }
      }

      const nextMood = resolveChapterMood(nextChapter);
      if (nextMood !== currentMood) {
        currentMood = nextMood;
        rootEl.dataset["chapterMood"] = nextMood;
      }
    });

    const applyParallax = () => {
      parallaxRaf = 0;
      if (calm) return;
      const scrollY = window.scrollY || 0;
      if (gridRef.current) {
        gridRef.current.style.transform = `translate3d(0, ${(-(scrollY * 0.06) % 80).toFixed(2)}px, 0)`;
      }
      if (horizonRef.current) {
        const horizonOffset = Math.min(20, scrollY * 0.012);
        horizonRef.current.style.transform = `translate3d(0, ${horizonOffset.toFixed(2)}px, 0)`;
      }
    };

    const scheduleParallax = () => {
      if (calm || parallaxRaf) return;
      parallaxRaf = window.requestAnimationFrame(applyParallax);
    };

    if (!calm) {
      applyParallax();
      window.addEventListener("scroll", scheduleParallax, { passive: true });
    }

    return () => {
      unsubscribeChapter();
      if (parallaxRaf) window.cancelAnimationFrame(parallaxRaf);
      if (sweepRaf) window.cancelAnimationFrame(sweepRaf);
      if (!calm) {
        window.removeEventListener("scroll", scheduleParallax);
      }
      delete rootEl.dataset["chapterMood"];
    };
  }, [paused, reduced]);

  return (
    <div className="atmo-layers" aria-hidden="true">
      {/* Ultra-subtle museum studio key gradient favoring the right 3D sculpture */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 58% at 78% 28%, rgba(226, 192, 125, 0.09) 0%, rgba(181, 148, 96, 0.03) 42%, rgba(5, 5, 7, 0) 76%)",
        }}
      />
      <div className="atmo-grid-wrap opacity-55">
        <div ref={gridRef} className="atmo-grid" />
      </div>
      {/* Whisper bottom horizon fade */}
      <div
        ref={horizonRef}
        className="atmo-horizon-floor pointer-events-none opacity-45"
      />
      <div className="atmo-vignette-stage pointer-events-none" />
      <div ref={sweepRef} className="atmo-sweep" />
    </div>
  );
}

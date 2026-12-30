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
 * Museum-grade secondary atmosphere: whisper-soft volumetric studio key veil driven
 * by semantic CSS mood tokens, soft readability vignette, and subtle chapter gleam.
 * Wallpaper grid overlays removed in default mode per DESIGN.md.
 */
export function AtmosphereLayers() {
  const veilRef = useRef<HTMLDivElement>(null);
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
      if (veilRef.current) {
        const shiftY = Math.min(28, scrollY * 0.015);
        veilRef.current.style.transform = `translate3d(0, ${shiftY.toFixed(2)}px, 0)`;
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
      {/* Token-driven volumetric studio key veil favoring the right 3D sculpture */}
      <div
        ref={veilRef}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 58% at 76% 28%, var(--ambient-tint, color-mix(in srgb, var(--champagne) 10%, transparent)) 0%, transparent 72%)",
        }}
      />
      <div className="atmo-vignette-stage pointer-events-none" />
      <div ref={sweepRef} className="atmo-sweep" />
    </div>
  );
}

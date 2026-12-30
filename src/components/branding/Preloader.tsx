import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { INTRO_DURATION_MS, INTRO_EXIT_MS } from "@/components/experience/motion";
import { navigation, profile } from "@/data/portfolio";
import { BrandMark } from "./BrandMark";

/**
 * Post-preloader anamorphic optical sweep that fires as the architectural
 * obsidian curtain parts upward. Preserves `.reveal-flash-layer` and
 * `.reveal-flash-bolts` selectors with a restrained horizontal light gleam
 * (no jagged lightning bolts, no expanding circular rings).
 */
export function RevealFlash({ active }: { active: boolean }) {
  const [visible, setVisible] = useState(false);
  const gleamId = useId().replace(/:/g, "");

  useEffect(() => {
    if (!active) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 920);
    return () => window.clearTimeout(timer);
  }, [active]);

  if (!visible) return null;

  const horizGradId = `flash-anamorphic-${gleamId}`;
  const vertGradId = `flash-vertical-${gleamId}`;

  return (
    <div className="reveal-flash-layer" aria-hidden="true">
      <div className="reveal-flash-bloom" />
      <div className="reveal-flash-beam" />
      <svg
        className="reveal-flash-bolts"
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id={horizGradId} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#E2C07D" stopOpacity="0" />
            <stop offset="28%" stopColor="#E2C07D" stopOpacity="0.32" />
            <stop offset="46%" stopColor="#F2DDB1" stopOpacity="0.88" />
            <stop offset="50%" stopColor="#F6F4EF" stopOpacity="0.96" />
            <stop offset="54%" stopColor="#F2DDB1" stopOpacity="0.88" />
            <stop offset="72%" stopColor="#E2C07D" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#BFA05F" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={vertGradId} x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#E2C07D" stopOpacity="0" />
            <stop offset="42%" stopColor="#F2DDB1" stopOpacity="0.36" />
            <stop offset="50%" stopColor="#F6F4EF" stopOpacity="0.62" />
            <stop offset="58%" stopColor="#F2DDB1" stopOpacity="0.36" />
            <stop offset="100%" stopColor="#E2C07D" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Clean anamorphic horizontal optical horizon gleam */}
        <line
          x1="0"
          y1="360"
          x2="1200"
          y2="360"
          stroke={`url(#${horizGradId})`}
          strokeWidth="1.5"
        />
        <line
          x1="220"
          y1="360"
          x2="980"
          y2="360"
          stroke={`url(#${horizGradId})`}
          strokeWidth="3.5"
          opacity="0.38"
        />
        {/* Subtle vertical aperture seam shimmer */}
        <line
          x1="600"
          y1="140"
          x2="600"
          y2="580"
          stroke={`url(#${vertGradId})`}
          strokeWidth="1"
          opacity="0.65"
        />
      </svg>
    </div>
  );
}

/**
 * Architectural Obsidian Curtain Preloader (6.0s non-blocking sequence):
 * - Bare official BrandMark framed by vertical brushed-brass aperture rules
 * - Zero circular gimbal rings, SVG tick dials, orbiting shards, or medallions
 * - Synchronized 01-08 chapter cadence and tabular 00-100% progress bar (ref-only updates)
 * - Full Skip control, Escape dismissal, static reduced-motion fallback, and top-scroll snap
 */
export function Preloader({
  onComplete,
  onRevealStart,
}: {
  onComplete?: () => void;
  onRevealStart?: () => void;
}) {
  const [phase, setPhase] = useState<"loading" | "leaving" | "done">("loading");
  const skip = useRef<HTMLButtonElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const chapterNumRef = useRef<HTMLSpanElement>(null);
  const chapterLabelRef = useRef<HTMLSpanElement>(null);
  const complete = useRef(onComplete);
  const revealStart = useRef(onRevealStart);
  const notified = useRef(false);
  const exiting = useRef(false);
  const doneRef = useRef(false);
  const teardownRef = useRef<(() => void) | null>(null);

  const firstChapter = navigation[0];

  useEffect(() => {
    complete.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    revealStart.current = onRevealStart;
  }, [onRevealStart]);

  const setFinalReadout = useCallback(() => {
    const finalChapter = navigation[navigation.length - 1];
    if (counterRef.current) counterRef.current.textContent = "100";
    if (progressRef.current) progressRef.current.style.transform = "scaleX(1)";
    if (chapterNumRef.current) {
      chapterNumRef.current.textContent = String(navigation.length).padStart(2, "0");
    }
    if (chapterLabelRef.current && finalChapter) {
      chapterLabelRef.current.textContent = finalChapter.label;
    }
  }, []);

  const triggerExit = useCallback(() => {
    if (exiting.current) return;
    exiting.current = true;
    setFinalReadout();
    revealStart.current?.();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase(reduced ? "done" : "leaving");
  }, [setFinalReadout]);

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    if (window.location.hash && window.location.hash !== "#home") {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") triggerExit();
    };
    document.addEventListener("keydown", onKeyDown);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setFinalReadout();
    }

    let rafId = 0;
    let lastChapterIdx = 0;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const linear = Math.min(1, Math.max(0, (now - startedAt) / INTRO_DURATION_MS));
      const eased = 1 - Math.pow(1 - linear, 2.25);

      if (!exiting.current) {
        const count = Math.min(100, Math.round(eased * 100));
        if (counterRef.current) {
          counterRef.current.textContent = String(count).padStart(2, "0");
        }
        if (progressRef.current) {
          progressRef.current.style.transform = `scaleX(${eased})`;
        }

        const chapterIdx = Math.min(
          navigation.length - 1,
          Math.floor(linear * navigation.length),
        );
        if (chapterIdx !== lastChapterIdx) {
          lastChapterIdx = chapterIdx;
          const chapter = navigation[chapterIdx];
          if (chapter) {
            if (chapterNumRef.current) {
              chapterNumRef.current.textContent = String(chapterIdx + 1).padStart(2, "0");
            }
            if (chapterLabelRef.current) {
              chapterLabelRef.current.textContent = chapter.label;
            }
          }
        }
      }

      if (!doneRef.current && linear < 1 && !exiting.current) {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (!reduced) {
      rafId = requestAnimationFrame(tick);
    }

    const end = setTimeout(triggerExit, INTRO_DURATION_MS);

    const teardown = () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("keydown", onKeyDown);
      clearTimeout(end);
    };
    teardownRef.current = teardown;

    return teardown;
  }, [setFinalReadout, triggerExit]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const end = setTimeout(() => setPhase("done"), reduced ? 0 : INTRO_EXIT_MS);
    return () => clearTimeout(end);
  }, [phase]);

  useEffect(() => {
    if (phase !== "done" || notified.current) return;
    notified.current = true;
    doneRef.current = true;
    teardownRef.current?.();
    teardownRef.current = null;
    const snapTop = () => {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      window.scrollTo(0, 0);
    };
    snapTop();
    complete.current?.();
    const frame = requestAnimationFrame(() => {
      snapTop();
    });
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  if (phase === "done") return null;

  const isLeaving = phase === "leaving";

  return (
    <div
      className={`portfolio-preloader ${isLeaving ? "is-leaving" : ""}`}
      role="status"
      aria-label="Loading Sion Thomas Samuel's portfolio"
    >
      {/* Subtle overhead velvet-obsidian light falloff (zero circular rings, zero tunnel frames) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 54% at 50% 42%, rgba(226, 192, 125, 0.085) 0%, rgba(10, 10, 14, 0.35) 52%, rgba(5, 5, 7, 0.96) 100%)",
        }}
      />

      {/* Quiet Editorial Top Bar */}
      <div className="preloader-top !text-[11px] !tracking-[0.2em] text-muted-foreground" aria-hidden="true">
        <span>{profile.city}</span>
        <span className="tabular-nums">Edition · 01–08</span>
      </div>

      {/* Centerpiece — Bare Official BrandMark Framed by Vertical Brushed-Brass Aperture Rules */}
      <div className="preloader-content w-full max-w-md px-6">
        <div
          aria-hidden="true"
          className="relative flex w-full max-w-[300px] items-center justify-center py-10 sm:py-12"
        >
          {/* Horizontal folio datum hairlines */}
          <span
            className="pointer-events-none h-px flex-1 bg-gradient-to-l from-[var(--champagne)]/45 to-transparent transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              opacity: isLeaving ? 0 : 1,
              transform: isLeaving ? "translate3d(-24px,0,0)" : "translate3d(0,0,0)",
            }}
          />

          {/* Vertical brass aperture seam — left */}
          <span
            className="pointer-events-none mx-5 h-28 w-px shrink-0 bg-gradient-to-b from-transparent via-[var(--champagne)]/65 to-transparent transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:mx-7 sm:h-32"
            style={{
              opacity: isLeaving ? 0 : 1,
              transform: isLeaving ? "translate3d(-28px,0,0) scaleY(0.7)" : "translate3d(0,0,0) scaleY(1)",
            }}
          />

          {/* Bare official traced STS monogram — zero backing circle, zero rings */}
          <div
            className="shrink-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              opacity: isLeaving ? 0 : 1,
              transform: isLeaving ? "translate3d(0,-12px,0) scale(0.96)" : "translate3d(0,0,0) scale(1)",
            }}
          >
            <BrandMark decorative className="h-auto w-[78px] sm:w-[92px]" />
          </div>

          {/* Vertical brass aperture seam — right */}
          <span
            className="pointer-events-none mx-5 h-28 w-px shrink-0 bg-gradient-to-b from-transparent via-[var(--champagne)]/65 to-transparent transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:mx-7 sm:h-32"
            style={{
              opacity: isLeaving ? 0 : 1,
              transform: isLeaving ? "translate3d(28px,0,0) scaleY(0.7)" : "translate3d(0,0,0) scaleY(1)",
            }}
          />

          {/* Horizontal folio datum hairline — right */}
          <span
            className="pointer-events-none h-px flex-1 bg-gradient-to-r from-[var(--champagne)]/45 to-transparent transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              opacity: isLeaving ? 0 : 1,
              transform: isLeaving ? "translate3d(24px,0,0)" : "translate3d(0,0,0)",
            }}
          />
        </div>

        {/* Solid Warm Alabaster Display Name (zero gradient clip) */}
        <p
          className="preloader-title mt-3 font-serif text-[clamp(1.75rem,3.1vw,2.45rem)] font-semibold leading-[1.06] tracking-[-0.02em]"
          style={{
            background: "none",
            WebkitBackgroundClip: "border-box",
            backgroundClip: "border-box",
            color: "var(--foreground)",
          }}
        >
          {profile.name}
        </p>

        {/* Quiet 01–08 Chapter Cadence Ticker */}
        <div
          aria-hidden="true"
          className="mt-3 flex items-center justify-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground"
        >
          <span ref={chapterNumRef} className="font-medium tabular-nums text-[var(--champagne)]">
            01
          </span>
          <span className="h-px w-4 bg-[var(--border)]" />
          <span ref={chapterLabelRef} className="min-w-[10.5rem] text-left text-muted-foreground">
            {firstChapter?.label ?? "Home"}
          </span>
        </div>

        {/* Ultra-Thin Champagne Hairline Progress + Tabular 00–100% Serif Counter */}
        <div className="preloader-meter mt-7 w-full max-w-[300px]" aria-hidden="true">
          <div className="preloader-track">
            <span
              ref={progressRef}
              style={{
                background: "var(--champagne)",
                boxShadow: "none",
              }}
            />
          </div>
          <div className="mt-3 flex items-baseline justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            <span>Loading monograph</span>
            <span className="font-serif text-2xl font-semibold leading-none tabular-nums tracking-[-0.02em] text-[var(--champagne-soft)]">
              <span ref={counterRef}>00</span>
              <span className="ml-0.5 font-mono text-[11px] tracking-[0.12em] text-[var(--champagne)]">%</span>
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Editorial Bar with Accessible Non-Blocking Skip Action */}
      <div className="preloader-bottom">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--faint)]" aria-hidden="true">
          Portfolio Monograph
        </span>
        <button
          ref={skip}
          type="button"
          onClick={triggerExit}
          className="preloader-skip group inline-flex min-h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 font-mono text-[11px] uppercase tracking-[0.16em] text-foreground transition-[border-color,color,background-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
        >
          <span>Skip to site</span>
          <ArrowRight
            className="size-3.5 text-[var(--champagne)] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
}
import { lazy, memo, Suspense, useEffect, useRef, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { chessComAwardsUrl, chessResults, chessStats } from "@/data/portfolio";
import {
  isLowEndOrAuditEnvironment,
  loadAchievementDrumChunk,
  loadBelowFoldSectionsChunk,
  loadChessBoardChunk,
  loadLeadershipCubeChunk,
} from "@/lib/idlePrefetch";
import { soundEngine } from "@/lib/sound";
import { ChessTelemetryBar } from "./ChessTelemetryPanel";
import { CountUp, Reveal, Section, SectionCrosshairs, SectionHeading, useInView } from "./shared";

const LazyAchievementDrum = lazy(loadAchievementDrumChunk);
const LazyChessBoard = lazy(loadChessBoardChunk);
const LazyLeadershipCube = lazy(loadLeadershipCubeChunk);
const LazyBelowFoldTopChunk = lazy(() =>
  loadBelowFoldSectionsChunk().then((m) => ({ default: m.BelowFoldGroupTop })),
);
const LazyBelowFoldBottomChunk = lazy(() =>
  loadBelowFoldSectionsChunk().then((m) => ({ default: m.BelowFoldGroupBottom })),
);

/** Exact-dimension skeleton matching Section 03's centered sticky scroll runway (0 CLS). */
function AchievementDrumSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading achievements showcase"
      className="scroll-runway scroll-runway-achievements"
    >
      <div className="scroll-sticky-stage">
        <div className="mx-auto flex w-full max-w-[var(--container-max)] flex-col">
          <div className="sticky-section-header">
            <SectionHeading
              id="achievements"
              index="03"
              eyebrow="Achievements"
              title="Results across code, competition and community."
              intro="Scroll through every milestone as each card rolls into view."
            />
          </div>
          <div className="mx-auto w-full max-w-[min(100%,900px)]">
            <div className="h-[clamp(410px,53vh,515px)] w-full rounded-3xl border border-white/[0.08] bg-[#09090d]/72" />
            <div className="mt-4 h-9 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Lightweight semantic SSR/Suspense fallback for Sections 03 & 04 (0 CLS, crawlable headings). */
function BelowFoldTopFallback() {
  return (
    <>
      <section
        id="achievements"
        aria-labelledby="achievements-h"
        className="below-fold-section relative scroll-mt-24 border-t border-white/[0.06] px-[var(--gutter-x)] py-28 md:py-36"
      >
        <div className="mx-auto w-full max-w-[var(--container-max)]">
          <h2
            id="achievements-h"
            className="max-w-4xl font-serif text-[clamp(2rem,4.4vw,3.75rem)] font-semibold leading-[1.04] tracking-[-0.02em] text-foreground"
          >
            Five flagship results across code, olympiads and chess.
          </h2>
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-6 lg:gap-6">
            <div className="h-64 rounded-2xl border border-white/[0.08] bg-[#0f0f13]/80 md:col-span-6 lg:col-span-4" />
            <div className="h-64 rounded-2xl border border-white/[0.08] bg-[#0f0f13]/80 md:col-span-6 lg:col-span-2" />
          </div>
        </div>
      </section>
      <section
        id="olympiads"
        aria-labelledby="olympiads-h"
        className="below-fold-section relative scroll-mt-24 border-t border-white/[0.06] px-[var(--gutter-x)] py-28 md:py-36"
      >
        <div className="mx-auto w-full max-w-[var(--container-max)]">
          <h2
            id="olympiads-h"
            className="max-w-4xl font-serif text-[clamp(2rem,4.4vw,3.75rem)] font-semibold leading-[1.04] tracking-[-0.02em] text-foreground"
          >
            Grade by grade, medal by medal.
          </h2>
          <div className="mt-10 h-72 rounded-2xl border border-white/[0.08] bg-[#0f0f13]/80" />
        </div>
      </section>
    </>
  );
}

/** Lightweight semantic SSR/Suspense fallback for Sections 07, 08 & Footer (0 CLS, crawlable headings). */
function BelowFoldBottomFallback() {
  return (
    <>
      <section
        id="beyond"
        aria-labelledby="beyond-h"
        className="below-fold-section relative scroll-mt-24 border-t border-white/[0.06] px-[var(--gutter-x)] py-28 md:py-36"
      >
        <div className="mx-auto w-full max-w-[var(--container-max)]">
          <h2
            id="beyond-h"
            className="max-w-4xl font-serif text-[clamp(2rem,4.4vw,3.75rem)] font-semibold leading-[1.04] tracking-[-0.02em] text-foreground"
          >
            Debate tables and basketball courts.
          </h2>
          <div className="mt-10 h-[clamp(395px,46vh,470px)] rounded-2xl border border-white/[0.08] bg-[#0f0f13]/80" />
        </div>
      </section>
      <section
        id="projects"
        aria-labelledby="projects-h"
        className="below-fold-section relative scroll-mt-24 border-t border-white/[0.06] px-[var(--gutter-x)] py-28 md:py-36"
      >
        <div className="mx-auto w-full max-w-[var(--container-max)]">
          <h2
            id="projects-h"
            className="max-w-4xl font-serif text-[clamp(2rem,4.4vw,3.75rem)] font-semibold leading-[1.04] tracking-[-0.02em] text-foreground"
          >
            What's next is still being built.
          </h2>
          <div className="mt-10 h-64 rounded-2xl border border-dashed border-white/[0.08] bg-[#0f0f13]/80" />
        </div>
      </section>
    </>
  );
}

/** Exact-dimension skeleton matching Section 05's interactive chessboard (0 CLS). */
function ChessBoardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading interactive chessboard"
      className="chess-board-shell w-full rounded-2xl p-5 sm:p-6"
    >
      <div className="h-[58px] border-b border-white/[0.08]" />
      <div className="mt-4 h-11 rounded-xl border border-white/[0.08] bg-[#070709]/75" />
      <div className="mt-5">
        <div className="chess-board-frame mx-auto max-w-[min(100%,480px)]">
          <div className="aspect-square w-full rounded-[6px] bg-[#161412]" />
        </div>
      </div>
      <div className="mt-5 h-[53px] border-t border-white/[0.08]" />
    </div>
  );
}

/** Exact-dimension skeleton matching Section 06's split sticky cube + 4-card dossier runway (0 CLS). */
function LeadershipCubeSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading leadership showcase"
      className="scroll-runway scroll-runway-leadership"
    >
      <div className="scroll-sticky-stage">
        <div className="mx-auto flex w-full max-w-[var(--container-max)] flex-col">
          <div className="sticky-section-header">
            <SectionHeading
              id="leadership"
              index="06"
              eyebrow="Leadership"
              tone="gold"
              title="Bringing people together, at scale."
              intro="Rotate the 3D cube or select any card in the leadership dossier; both stay in sync."
            />
          </div>
          <div className="leadership-split grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col items-center lg:col-span-7">
              <div className="monolith-cube-stage mx-auto flex flex-col items-center justify-center">
                <div className="h-[var(--cube-h)] w-[var(--cube-w)] rounded-2xl border border-white/[0.08] bg-[#101016]/85" />
                <div className="h-[clamp(44px,6vw,72px)] w-full" />
              </div>
              <div className="mt-2 h-[76px] w-full max-w-[min(100%,520px)]" />
            </div>
            <div className="flex flex-col gap-2.5 lg:col-span-5">
              <div className="mb-1 h-4 w-36 rounded bg-white/[0.06]" />
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[108px] rounded-xl border border-white/[0.08] bg-[#0B0B10]/82" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const LazyBelowFoldTop = memo(function LazyBelowFoldTop() {
  const fallback = <BelowFoldTopFallback />;
  return (
    <ClientOnly fallback={fallback}>
      <Suspense fallback={fallback}>
        <LazyBelowFoldTopChunk />
      </Suspense>
    </ClientOnly>
  );
});

export const LazyBelowFoldBottom = memo(function LazyBelowFoldBottom() {
  const fallback = <BelowFoldBottomFallback />;
  return (
    <ClientOnly fallback={fallback}>
      <Suspense fallback={fallback}>
        <LazyBelowFoldBottomChunk />
      </Suspense>
    </ClientOnly>
  );
});

export const LazyAchievementsSection = memo(function LazyAchievementsSection() {
  const fallback = <AchievementDrumSkeleton />;
  return (
    <section
      id="achievements"
      aria-labelledby="achievements-h"
      className="relative scroll-mt-0 overflow-x-clip border-t border-white/[0.06]"
    >
      <SectionCrosshairs />
      <ClientOnly fallback={fallback}>
        <Suspense fallback={fallback}>
          <LazyAchievementDrum />
        </Suspense>
      </ClientOnly>
    </section>
  );
});

export const LazyChessSection = memo(function LazyChessSection() {
  const [activeTournament, setActiveTournament] = useState(0);
  const boardFallback = <ChessBoardSkeleton />;

  return (
    <Section id="chess" choreography="split-horizon" className="below-fold-section overflow-x-clip">
      <SectionHeading
        id="chess"
        index="05"
        eyebrow="Chess"
        tone="orange"
        title={
          <>
            Sixty-four squares, <span className="italic text-primary">thousands of games.</span>
          </>
        }
        intro="Official FIDE Arena Candidate Master (ACM), over-the-board results, and the communities built around the game."
      />

      <Reveal variant="split-left" delay={0}>
        <div
          data-tilt-max="3"
          className="glass-card luxury-frame tilt-specular grid divide-y divide-white/[0.08] overflow-hidden rounded-2xl sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4"
        >
          {chessStats.map((s) => (
            <div key={s.label} className="stat-cell group p-6 md:p-8">
              <p className="font-serif text-[clamp(2.25rem,3.6vw,3.1rem)] font-semibold leading-none tabular-nums text-primary transition-transform duration-500 ease-out group-hover:-translate-y-0.5">
                {s.display ? <span>{s.display}</span> : <CountUp value={s.value} suffix={s.suffix} />}
              </p>
              <p className="mt-3 text-sm font-medium text-foreground">{s.label}</p>
              <p className="mt-1 text-xs text-faint">{s.note}</p>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal variant="split-left" delay={60} className="mt-6">
        <ChessTelemetryBar />
      </Reveal>

      <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
        <Reveal variant="split-right" delay={0} className="w-full min-w-0 lg:col-span-7">
          <ClientOnly fallback={boardFallback}>
            <Suspense fallback={boardFallback}>
              <LazyChessBoard />
            </Suspense>
          </ClientOnly>
        </Reveal>
        <Reveal variant="split-right" delay={70} className="lg:relative lg:col-span-5">
          <div className="h-full lg:absolute lg:inset-0">
            <div
              data-tilt-max="3"
              className="glass-card bento-spotlight luxury-frame tilt-specular flex h-full flex-col overflow-hidden rounded-2xl p-6 sm:p-7"
            >
              <div className="relative z-10 flex min-h-0 flex-1 flex-col">
                <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
                  <h3 className="font-mono text-[11px] uppercase tracking-[0.25em] text-primary">Tournament results</h3>
                  <span className="font-mono text-[10px] tabular-nums uppercase tracking-[0.18em] text-faint">
                    0{activeTournament + 1} / 0{chessResults.length} · Scroll
                  </span>
                </div>
                <ul
                  aria-label="Tournament results list"
                  tabIndex={0}
                  className="tournament-scroll min-h-0 max-h-[340px] flex-1 divide-y divide-white/[0.08] overflow-y-auto overscroll-contain border-y border-white/[0.08] pr-1.5 lg:max-h-none"
                >
                  {chessResults.map((r, idx) => {
                    const isSelected = activeTournament === idx;
                    return (
                      <li
                        key={r.title + r.result}
                        onMouseEnter={() => setActiveTournament(idx)}
                        onClick={() => setActiveTournament(idx)}
                        className={`group relative grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-3 py-4 transition-colors duration-150 ${
                          isSelected ? "bg-[#E2C07D]/[0.07]" : "hover:bg-white/[0.025]"
                        }`}
                      >
                        <div
                          className={`min-w-0 transition-transform duration-150 ${
                            isSelected ? "translate-x-1" : "group-hover:translate-x-0.5"
                          }`}
                        >
                          <p className="font-sans text-base font-semibold text-foreground">{r.title}</p>
                          <p className="mt-0.5 text-sm text-muted-foreground">{r.result}</p>
                        </div>
                        <span
                          className={`font-serif text-3xl font-semibold tabular-nums text-primary transition-transform duration-150 ${
                            isSelected ? "scale-105" : "group-hover:scale-105"
                          }`}
                        >
                          {r.count}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 shrink-0">
                  <a
                    href={chessComAwardsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="OPEN"
                    className="btn-gold-glass ripple group/awards inline-flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/65 hover:text-primary"
                  >
                    <span>See more online tournament results from Chess.com</span>
                    <ArrowUpRight
                      className="size-4 shrink-0 text-primary transition-transform duration-200 group-hover/awards:translate-x-0.5 group-hover/awards:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>

              <div className="relative z-10 mt-4 shrink-0">
                <blockquote className="rounded-xl border border-[#E2C07D]/30 bg-gradient-to-br from-[#16120B]/88 to-[#070709]/80 px-4 py-3.5 text-sm font-light leading-relaxed text-muted-foreground">
                  Awarded the official{" "}
                  <span className="font-medium text-primary">FIDE Arena Candidate Master (ACM)</span> title on World
                  Chess, backed by 11,700+ online games and over-the-board tournament wins.
                </blockquote>
                <p className="mt-3 text-xs text-faint">
                  Arena Candidate Master (ACM) is an official FIDE Online Arena title via World Chess; Chess.com
                  tournament podiums are online events.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
});

export const LazyLeadershipSection = memo(function LazyLeadershipSection() {
  const { ref, inView } = useInView<HTMLElement>();
  const tickedRef = useRef(false);
  const fallback = <LeadershipCubeSkeleton />;

  useEffect(() => {
    if (!inView || tickedRef.current) return;
    tickedRef.current = true;
    if (isLowEndOrAuditEnvironment()) return;
    soundEngine.playHoverTick();
  }, [inView]);

  return (
    <section
      ref={ref}
      id="leadership"
      data-choreography="iris-aperture"
      aria-labelledby="leadership-h"
      className={`relative scroll-mt-0 border-t border-white/[0.06] ${
        inView ? "section-in-view" : ""
      }`}
    >
      <SectionCrosshairs active={inView} />
      <ClientOnly fallback={fallback}>
        <Suspense fallback={fallback}>
          <LazyLeadershipCube />
        </Suspense>
      </ClientOnly>
    </section>
  );
});

import { memo } from "react";
import { chessStats } from "@/data/portfolio";
import { ChessBoard } from "./ChessBoard";
import { ChessTelemetryBar } from "./ChessTelemetryPanel";
import { LeadershipCube } from "./LeadershipCube";
import { TournamentResultsCard } from "./TournamentResultsCard";
import {
  CountUp,
  Reveal,
  Section,
  SectionCrosshairs,
  SectionHeading,
  WordRise,
  useInView,
} from "./shared";

export { About } from "./AboutSection";
export { Achievements, Beyond, Footer, Olympiads, Projects } from "./BelowFoldSections";

/* ---------- Chess (Synchronous wrapper for unit tests) ---------- */
export const Chess = memo(function Chess() {
  return (
    <Section id="chess" choreography="split-horizon" className="below-fold-section overflow-hidden">
      <SectionHeading
        id="chess"
        index="05"
        eyebrow="Chess"
        tone="orange"
        title={
          <>
            <WordRise text="Sixty-four squares," />{" "}
            <span className="italic text-primary">
              <WordRise text="thousands of games." baseDelay={190} />
            </span>
          </>
        }
        intro="Official FIDE Arena Candidate Master (ACM), over-the-board results, and the communities built around the game."
      />

      <Reveal variant="zoom">
        <div
          className="glass-card luxury-frame relative grid divide-y divide-[var(--border)] overflow-hidden rounded-2xl sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4"
        >
          {chessStats.map((s, i) => (
            <Reveal
              key={s.label}
              delay={i * 75}
              className="stat-cell group p-6 md:p-8"
            >
              <p className="font-serif text-[clamp(2.25rem,3.6vw,3.1rem)] font-semibold leading-none tabular-nums text-primary transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5">
                {s.display ? <span>{s.display}</span> : <CountUp value={s.value} suffix={s.suffix} />}
              </p>
              <p className="mt-3 text-sm font-medium text-foreground">
                {s.label}
              </p>
              <p className="mt-1 text-xs text-faint">{s.note}</p>
            </Reveal>
          ))}
        </div>
      </Reveal>

      <Reveal variant="pop" delay={90} className="mt-6">
        <ChessTelemetryBar />
      </Reveal>

      <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
        <Reveal variant="slide-left" className="w-full min-w-0 lg:col-span-7">
          <ChessBoard />
        </Reveal>
        <Reveal variant="slide-right" delay={120} className="lg:relative lg:col-span-5">
          <div className="h-full lg:absolute lg:inset-0">
            <TournamentResultsCard />
          </div>
        </Reveal>
      </div>
    </Section>
  );
});

/* ---------- Leadership (Section 06 — Centered Sticky Scroll-Pinned 4-Faced Cube) ---------- */
export const Leadership = memo(function Leadership() {
  const { ref, inView } = useInView<HTMLElement>();
  return (
    <section
      id="leadership"
      ref={ref}
      aria-labelledby="leadership-h"
      className={`section-shell relative scroll-mt-0 overflow-x-clip border-t border-[var(--border)] ${
        inView ? "section-in-view" : ""
      }`}
    >
      <SectionCrosshairs active={inView} />
      <LeadershipCube />
    </section>
  );
});

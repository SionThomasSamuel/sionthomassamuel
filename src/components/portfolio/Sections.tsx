import { memo, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { chessComAwardsUrl, chessResults, chessStats } from "@/data/portfolio";
import { ChessBoard } from "./ChessBoard";
import { ChessTelemetryBar } from "./ChessTelemetryPanel";
import { LeadershipCube } from "./LeadershipCube";
import {
  CountUp,
  Reveal,
  Section,
  SectionCrosshairs,
  SectionHeading,
  Typewriter,
  WordRise,
  useInView,
} from "./shared";

export { About } from "./AboutSection";
export { Achievements, Beyond, Footer, Olympiads, Projects } from "./BelowFoldSections";

/* ---------- Chess (Synchronous wrapper for unit tests) ---------- */
export const Chess = memo(function Chess() {
  const [activeTournament, setActiveTournament] = useState(0);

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
          data-tilt-max="3"
          className="glass-card luxury-frame tilt-specular relative grid divide-y divide-white/[0.08] overflow-hidden rounded-2xl sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4"
        >
          <span className="flash-sweep" aria-hidden="true" />
          {chessStats.map((s, i) => (
            <Reveal
              key={s.label}
              delay={i * 75}
              className="stat-cell tactile-surface ripple group cursor-pointer p-6 transition-[transform,background-color] duration-200 hover:bg-[#E2C07D]/[0.05] active:scale-[0.985] md:p-8"
            >
              <p className="font-serif text-[clamp(2.25rem,3.6vw,3.1rem)] font-semibold leading-none tabular-nums text-primary transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-105">
                {s.display ? <span>{s.display}</span> : <CountUp value={s.value} suffix={s.suffix} />}
              </p>
              <p className="mt-3 text-sm font-medium text-foreground transition-colors group-hover:text-primary/95">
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
            <div
              data-tilt-max="3"
              className="glass-card bento-spotlight luxury-frame tilt-specular relative flex h-full flex-col overflow-hidden rounded-2xl p-6 sm:p-7"
            >
              <span className="flash-sweep" aria-hidden="true" />
              <div className="relative z-10 flex min-h-0 flex-1 flex-col">
                <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
                  <h3 className="font-mono text-[11px] uppercase tracking-[0.25em] text-primary">
                    <Typewriter text="Tournament results" speed={24} delay={120} caret={true} />
                  </h3>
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
                        data-cursor="VIEW"
                        style={{ "--i": idx, "--stagger-base": "100ms", "--stagger-step": "75ms" } as CSSProperties}
                        className={`stagger-row tactile-surface ripple group relative grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-3.5 py-4 transition-[transform,background-color] duration-150 active:scale-[0.99] ${
                          isSelected ? "bg-[#E2C07D]/[0.08]" : "hover:bg-white/[0.03]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-y-2 left-0 w-[2px] rounded-full bg-primary transition-[transform,opacity] duration-200 ${
                            isSelected ? "scale-y-100 opacity-100 shadow-[0_0_10px_#e2c07d]" : "scale-y-0 opacity-0 group-hover:scale-y-75 group-hover:opacity-60"
                          }`}
                        />
                        <div
                          className={`min-w-0 transition-transform duration-150 ${
                            isSelected ? "translate-x-1.5" : "group-hover:translate-x-1"
                          }`}
                        >
                          <p className="font-sans text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                            {r.title}
                          </p>
                          <p className="mt-0.5 text-sm text-muted-foreground">{r.result}</p>
                        </div>
                        <span
                          className={`font-serif text-3xl font-semibold tabular-nums text-primary transition-transform duration-200 ${
                            isSelected ? "scale-110" : "group-hover:scale-110"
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

              <div className="stagger-child relative z-10 mt-4 shrink-0" style={{ "--i": 4 } as CSSProperties}>
                <blockquote className="tactile-surface ripple rounded-xl border border-[#E2C07D]/30 bg-gradient-to-br from-[#16120B]/88 to-[#070709]/80 px-4 py-3.5 text-sm font-light leading-relaxed text-muted-foreground transition-[border-color,background-color] duration-200 hover:border-primary/45 hover:bg-[#0c0c12]/80">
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

/* ---------- Leadership (Section 06 — Centered Sticky Scroll-Pinned 4-Faced Cube) ---------- */
export const Leadership = memo(function Leadership() {
  const { ref, inView } = useInView<HTMLElement>();
  return (
    <section
      id="leadership"
      ref={ref}
      aria-labelledby="leadership-h"
      className={`section-shell relative scroll-mt-0 overflow-x-clip border-t border-white/[0.06] ${
        inView ? "section-in-view" : ""
      }`}
    >
      <SectionCrosshairs active={inView} />
      <LeadershipCube />
    </section>
  );
});

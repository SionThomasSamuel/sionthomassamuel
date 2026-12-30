import { memo, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  chessComAwardsUrl,
  chessResults,
  matchesTournamentFilter,
  tournamentFilters,
  type TournamentFilterId,
} from "@/data/portfolio";
import { Typewriter } from "./shared";

interface TournamentResultsCardProps {
  /** Uses Typewriter heading animation in synchronous Section variant. */
  animatedHeading?: boolean;
}

export const TournamentResultsCard = memo(function TournamentResultsCard({
  animatedHeading = false,
}: TournamentResultsCardProps) {
  const [activeFilter, setActiveFilter] = useState<TournamentFilterId>("all");
  const [activeTournament, setActiveTournament] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listId = useId();

  const filteredResults = useMemo(
    () => chessResults.filter((entry) => matchesTournamentFilter(entry, activeFilter)),
    [activeFilter],
  );

  const filterCounts = useMemo(() => {
    const counts: Record<TournamentFilterId, number> = {
      all: chessResults.length,
      first: 0,
      arena: 0,
      swiss: 0,
    };
    for (const entry of chessResults) {
      if (matchesTournamentFilter(entry, "first")) counts.first += 1;
      if (matchesTournamentFilter(entry, "arena")) counts.arena += 1;
      if (matchesTournamentFilter(entry, "swiss")) counts.swiss += 1;
    }
    return counts;
  }, []);

  const safeIndex =
    filteredResults.length > 0 ? Math.min(activeTournament, filteredResults.length - 1) : 0;

  const handleFilterChange = (filterId: TournamentFilterId) => {
    setActiveFilter(filterId);
    setActiveTournament(0);
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIdx = tournamentFilters.findIndex((tab) => tab.id === activeFilter);
    if (currentIdx === -1) return;

    let nextIdx = -1;
    if (event.key === "ArrowRight") {
      nextIdx = (currentIdx + 1) % tournamentFilters.length;
    } else if (event.key === "ArrowLeft") {
      nextIdx = (currentIdx - 1 + tournamentFilters.length) % tournamentFilters.length;
    } else if (event.key === "Home") {
      nextIdx = 0;
    } else if (event.key === "End") {
      nextIdx = tournamentFilters.length - 1;
    }

    if (nextIdx === -1) return;
    const nextTab = tournamentFilters[nextIdx];
    if (!nextTab) return;

    event.preventDefault();
    handleFilterChange(nextTab.id);
    tabRefs.current[nextIdx]?.focus();
  };

  return (
    <div
      data-tilt-max="3"
      className="glass-card bento-spotlight luxury-frame tilt-specular relative flex h-full flex-col overflow-hidden rounded-2xl p-6 sm:p-7"
    >
      <span className="flash-sweep" aria-hidden="true" />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.25em] text-primary">
            {animatedHeading ? (
              <Typewriter text="Tournament results" speed={24} delay={120} caret={true} />
            ) : (
              "Tournament results"
            )}
          </h3>
          <span
            aria-hidden="true"
            className="font-mono text-[10px] tabular-nums uppercase tracking-[0.18em] text-faint"
          >
            {filteredResults.length > 0
              ? `${String(safeIndex + 1).padStart(2, "0")} / ${String(filteredResults.length).padStart(2, "0")}`
              : "00 / 00"}{" "}
            · Scroll
          </span>
        </div>

        {/* Editorial Segmented Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter tournament results"
          onKeyDown={handleTabKeyDown}
          className="mb-3.5 flex shrink-0 flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-[#070709]/80 p-1"
        >
          {tournamentFilters.map((tab, tabIdx) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tabIdx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={listId}
                tabIndex={isActive ? 0 : -1}
                onClick={() => handleFilterChange(tab.id)}
                className={`inline-flex min-h-7 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 ${
                  isActive
                    ? "bg-primary/18 text-primary ring-1 ring-primary/45"
                    : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  aria-hidden="true"
                  className={`tabular-nums text-[9px] ${isActive ? "text-primary/90" : "text-faint"}`}
                >
                  {filterCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <ul
          id={listId}
          aria-label="Tournament results list"
          tabIndex={0}
          className="tournament-scroll min-h-0 max-h-[340px] flex-1 divide-y divide-white/[0.08] overflow-y-auto overscroll-contain border-y border-white/[0.08] pr-1.5 lg:max-h-none"
        >
          {filteredResults.map((r, idx) => {
            const isSelected = safeIndex === idx;
            return (
              <li
                key={`${activeFilter}-${r.title}-${r.result}-${idx}`}
                onMouseEnter={() => setActiveTournament(idx)}
                onClick={() => setActiveTournament(idx)}
                data-cursor="VIEW"
                style={{ "--i": idx, "--stagger-base": "60ms", "--stagger-step": "45ms" } as CSSProperties}
                className={`stagger-row tactile-surface ripple group relative grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-3.5 py-3.5 transition-[transform,background-color] duration-150 active:scale-[0.99] ${
                  isSelected ? "bg-[#E2C07D]/[0.08]" : "hover:bg-white/[0.03]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-2 left-0 w-[2px] rounded-full bg-primary transition-[transform,opacity] duration-200 ${
                    isSelected
                      ? "scale-y-100 opacity-100 shadow-[0_0_10px_#e2c07d]"
                      : "scale-y-0 opacity-0 group-hover:scale-y-75 group-hover:opacity-60"
                  }`}
                />
                <div
                  className={`min-w-0 transition-transform duration-150 ${
                    isSelected ? "translate-x-1.5" : "group-hover:translate-x-1"
                  }`}
                >
                  <p className="font-sans text-[15px] font-semibold text-foreground transition-colors group-hover:text-primary">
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
  );
});

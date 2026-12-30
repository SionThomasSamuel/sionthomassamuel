import { memo, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  chessComAwardsUrl,
  chessResults,
  matchesTournamentFilter,
  tournamentFilters,
  type TournamentFilterId,
} from "@/data/portfolio";

interface TournamentResultsCardProps {
  /** Retained for API compatibility with synchronous Section variant. */
  animatedHeading?: boolean;
}

export const TournamentResultsCard = memo(function TournamentResultsCard({
  animatedHeading: _animatedHeading = false,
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
      data-tilt-max="2"
      className="glass-card luxury-frame relative flex h-full flex-col overflow-hidden rounded-2xl p-6 sm:p-7"
    >
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <div className="mb-3.5 flex shrink-0 items-center justify-between gap-3">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.24em] text-primary">
            Tournament results
          </h3>
          <span
            aria-hidden="true"
            className="font-mono text-[11px] tabular-nums uppercase tracking-[0.14em] text-faint"
          >
            {filteredResults.length > 0
              ? `${String(safeIndex + 1).padStart(2, "0")} / ${String(filteredResults.length).padStart(2, "0")}`
              : "00 / 00"}{" "}
            · Scroll
          </span>
        </div>

        {/* Open Underline Category Filter Tabs (no nested outer box) */}
        <div
          role="tablist"
          aria-label="Filter tournament results"
          onKeyDown={handleTabKeyDown}
          className="mb-2 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-[var(--border)] pb-2.5"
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
                className={`relative inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap border-b-2 pb-1 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
                  isActive
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  aria-hidden="true"
                  className={`tabular-nums text-[10px] ${isActive ? "text-primary/90" : "text-faint"}`}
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
          className="tournament-scroll min-h-0 max-h-[340px] flex-1 divide-y divide-[var(--border)] overflow-y-auto overscroll-contain border-b border-[var(--border)] pr-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 lg:max-h-none"
        >
          {filteredResults.map((r, idx) => {
            const isSelected = safeIndex === idx;
            return (
              <li
                key={`${activeFilter}-${r.title}-${r.result}-${idx}`}
                onMouseEnter={() => setActiveTournament(idx)}
                onClick={() => setActiveTournament(idx)}
                data-cursor="VIEW"
                style={{ "--i": idx, "--stagger-base": "60ms", "--stagger-step": "40ms" } as CSSProperties}
                className={`stagger-row group relative grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-3 py-3.5 transition-colors duration-150 ${
                  isSelected ? "bg-primary/[0.08]" : "hover:bg-foreground/[0.03]"
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`font-sans text-[15px] font-semibold transition-colors ${
                      isSelected ? "text-[var(--champagne-soft)]" : "text-foreground group-hover:text-primary"
                    }`}
                  >
                    {r.title}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{r.result}</p>
                </div>
                <span className="font-serif text-3xl font-semibold tabular-nums text-primary">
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
            className="btn-gold-glass group/awards inline-flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/55 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
          >
            <span>See more online tournament results from Chess.com</span>
            <ArrowUpRight
              className="size-4 shrink-0 text-primary transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/awards:translate-x-0.5 group-hover/awards:-translate-y-0.5"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>

      <div className="relative z-10 mt-5 shrink-0 border-t border-[var(--border)] pt-4">
        <blockquote className="text-[13px] font-normal leading-relaxed text-muted-foreground">
          Awarded the official{" "}
          <span className="font-medium text-primary">FIDE Arena Candidate Master (ACM)</span> title on World
          Chess, backed by 11,700+ online games and over-the-board tournament wins.
        </blockquote>
        <p className="mt-2.5 text-xs leading-relaxed text-faint">
          Arena Candidate Master (ACM) is an official FIDE Online Arena title via World Chess; Chess.com
          tournament podiums are online events.
        </p>
      </div>
    </div>
  );
});

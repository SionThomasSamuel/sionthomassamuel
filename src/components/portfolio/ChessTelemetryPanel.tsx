import { memo, useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { chessTelemetry, fetchLivePlatformRatings } from "@/data/chessTelemetry";
import { chessTournamentParticipation } from "@/data/portfolio";
import { useInView } from "./shared";

/** Section 05 — Multi-Platform Rating Telemetry Bar (Live Chess.com & Lichess APIs + Manual FIDE Online Arena) */
export const ChessTelemetryBar = memo(function ChessTelemetryBar() {
  const { ref, inView } = useInView<HTMLDivElement>();
  const { fideOnlineArena, chessCom, lichess } = chessTelemetry;

  const [chessComRapid, setChessComRapid] = useState<number>(chessCom.fallbackRapid);
  const [lichessRapid, setLichessRapid] = useState<number>(lichess.fallbackRapid);
  const [chessComLive, setChessComLive] = useState(false);
  const [lichessLive, setLichessLive] = useState(false);

  useEffect(() => {
    if (!inView || typeof window === "undefined") return;

    let mounted = true;

    void fetchLivePlatformRatings().then((result) => {
      if (!mounted) return;
      if (result.chessComRapid !== null) {
        setChessComRapid(result.chessComRapid);
        setChessComLive(true);
      }
      if (result.lichessRapid !== null) {
        setLichessRapid(result.lichessRapid);
        setLichessLive(true);
      }
    });

    return () => {
      mounted = false;
    };
  }, [inView]);

  return (
    <div
      ref={ref}
      className="editorial-ledger relative border-y border-[var(--border)] bg-[var(--surface)]/88 px-5 py-7 sm:px-8 sm:py-8"
    >
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] pb-3.5">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.24em] text-primary">
          Multi-Platform Rating Monitor
        </h3>
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">
          {chessComLive && lichessLive
            ? "Live Chess.com & Lichess APIs · FOA Manual"
            : chessComLive || lichessLive
              ? "Live Rating Sync · FOA Manual"
              : "Chess.com · Lichess · FOA"}
        </span>
      </div>

      <ul
        aria-label="Multi-platform chess ratings"
        className="grid grid-cols-1 divide-y divide-[var(--border)] lg:grid-cols-3 lg:divide-x lg:divide-y-0"
      >
        {/* 1. FIDE Online Arena (World Chess) — Official ACM Title + Manually Updated Ratings */}
        <li className="pb-6 lg:pb-0 lg:pr-8">
          <a
            href={fideOnlineArena.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="OPEN"
            aria-label={`FIDE Online Arena (World Chess) profile: Official ${fideOnlineArena.title} (${fideOnlineArena.titleShort}), Rapid ${fideOnlineArena.rapid}, Blitz ${fideOnlineArena.blitz}, manually updated`}
            className="editorial-ledger-row group relative flex h-full flex-col justify-between pb-3 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-sans text-base font-semibold tracking-[-0.01em] text-foreground [text-wrap:balance] transition-colors group-hover:text-[var(--champagne-soft)]">
                    {fideOnlineArena.platform}
                  </p>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-primary/90">
                    {fideOnlineArena.network} · {fideOnlineArena.title}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                    {fideOnlineArena.tierLabel}
                  </span>
                  <ArrowUpRight
                    className="size-4 text-primary/75 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 divide-x divide-[var(--border)]">
                <div className="pr-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Rapid</p>
                  <p className="mt-1.5 font-serif text-[clamp(2.2rem,3.4vw,3rem)] font-semibold leading-none tabular-nums text-primary">
                    {fideOnlineArena.rapid}
                  </p>
                </div>
                <div className="pl-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Blitz</p>
                  <p className="mt-1.5 font-serif text-[clamp(2.2rem,3.4vw,3rem)] font-semibold leading-none tabular-nums text-foreground">
                    {fideOnlineArena.blitz}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              <span className="text-primary">{fideOnlineArena.statusNote}</span>
              <span className="text-faint">{fideOnlineArena.updateNote}</span>
            </div>
          </a>
        </li>

        {/* 2. Chess.com (codex-ss) — Live Rapid via Chess.com Public API */}
        <li className="py-6 lg:px-8 lg:py-0">
          <a
            href={chessCom.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="OPEN"
            aria-label={`Chess.com (${chessCom.handle}) profile: ${chessComLive ? "Live " : ""}Rapid ${chessComRapid}`}
            className="editorial-ledger-row group relative flex h-full flex-col justify-between pb-3 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-sans text-base font-semibold tracking-[-0.01em] text-foreground transition-colors group-hover:text-primary">
                    {chessCom.platform}
                  </p>
                  <p className="mt-1 font-mono text-[11px] tracking-[0.12em] text-muted-foreground">
                    {chessCom.handle}
                  </p>
                </div>
                <ArrowUpRight
                  className="size-4 shrink-0 text-faint transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </div>

              <div className="mt-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Rapid</p>
                <p className="mt-1.5 font-serif text-[clamp(2.2rem,3.4vw,3rem)] font-semibold leading-none tabular-nums text-primary">
                  {chessComRapid}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              <span className={chessComLive ? "text-primary/90" : ""}>
                {chessComLive ? "Live via Chess.com API" : "Rapid Rating"}
              </span>
              <span className="text-faint">Rapid</span>
            </div>
          </a>
        </li>

        {/* 3. Lichess (Sion_Thomas) — Live Rapid via Lichess Public API */}
        <li className="pt-6 lg:pl-8 lg:pt-0">
          <a
            href={lichess.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="OPEN"
            aria-label={`Lichess (${lichess.handle}) profile: ${lichessLive ? "Live " : ""}Rapid ${lichessRapid}, ${lichess.arenaPoints} Arena Pts`}
            className="editorial-ledger-row group relative flex h-full flex-col justify-between pb-3 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-sans text-base font-semibold tracking-[-0.01em] text-foreground transition-colors group-hover:text-primary">
                    {lichess.platform}
                  </p>
                  <p className="mt-1 font-mono text-[11px] tracking-[0.12em] text-muted-foreground">
                    {lichess.handle}
                  </p>
                </div>
                <ArrowUpRight
                  className="size-4 shrink-0 text-faint transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </div>

              <div className="mt-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Rapid</p>
                <p className="mt-1.5 font-serif text-[clamp(2.2rem,3.4vw,3rem)] font-semibold leading-none tabular-nums text-primary">
                  {lichessRapid}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              <span className={lichessLive ? "text-primary/90" : ""}>
                {lichessLive ? "Live via Lichess API" : "Rapid Rating"}
              </span>
              <span className="tabular-nums text-primary">{lichess.arenaPoints} Arena Pts</span>
            </div>
          </a>
        </li>
      </ul>

      <div className="mt-8 border-t border-[var(--border)] pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.24em] text-primary">
            {chessTournamentParticipation.eyebrow}
          </h4>
          <span className="font-mono text-[11px] tabular-nums uppercase tracking-[0.16em] text-faint">
            {chessTournamentParticipation.total} Tournaments Played
          </span>
        </div>

        <p className="mt-2.5 max-w-[65ch] text-sm font-normal leading-relaxed text-muted-foreground">
          {chessTournamentParticipation.summary}
        </p>

        <ul
          aria-label="Chess tournament participation by platform"
          className="mt-5 grid grid-cols-1 divide-y divide-[var(--border)] border-t border-[var(--border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        >
          {chessTournamentParticipation.platforms.map((item, idx) => (
            <li
              key={item.platform}
              className={`group flex items-baseline justify-between gap-4 py-4 transition-colors duration-200 ${
                idx === 0 ? "sm:pr-8" : idx === 1 ? "sm:px-8" : "sm:pl-8"
              }`}
            >
              <div className="min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground transition-colors group-hover:text-foreground">
                  {item.platform}
                </p>
                <p className="mt-0.5 text-xs text-faint">{item.label}</p>
              </div>
              <p className="font-serif text-3xl font-semibold leading-none tabular-nums text-primary">
                {item.count}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
});

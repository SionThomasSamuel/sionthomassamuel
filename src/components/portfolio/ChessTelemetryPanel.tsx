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
      data-tilt-max="2.5"
      className="glass-card bento-spotlight luxury-frame tilt-specular relative overflow-hidden rounded-2xl p-6 sm:p-7"
    >
      <span className="flash-sweep" aria-hidden="true" />
      <div className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.25em] text-primary">
          Multi-Platform Rating Monitor
        </h3>
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-faint">
          {chessComLive && lichessLive
            ? "Live Chess.com & Lichess APIs · FOA Manual"
            : chessComLive || lichessLive
              ? "Live Rating Sync · FOA Manual"
              : "Chess.com · Lichess · FOA"}
        </span>
      </div>

      <ul
        aria-label="Multi-platform chess ratings"
        className="relative z-10 grid grid-cols-1 divide-y divide-white/[0.08] lg:grid-cols-3 lg:divide-x lg:divide-y-0"
      >
        {/* 1. FIDE Online Arena (World Chess) — Official ACM Title + Manually Updated Ratings */}
        <li className="pb-5 lg:pb-0 lg:pr-6">
          <a
            href={fideOnlineArena.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="OPEN"
            aria-label={`FIDE Online Arena (World Chess) profile: Official ${fideOnlineArena.title} (${fideOnlineArena.titleShort}), Rapid ${fideOnlineArena.rapid}, Blitz ${fideOnlineArena.blitz}, manually updated`}
            className="group flex h-full flex-col justify-between rounded-xl p-1 transition-colors duration-200 hover:bg-[#E2C07D]/[0.04]"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-sans text-base font-semibold text-foreground [text-wrap:balance] transition-colors group-hover:text-[#FFF8E8]">
                    {fideOnlineArena.platform}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.18em] text-primary/90">
                    {fideOnlineArena.network} · {fideOnlineArena.title}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
                    {fideOnlineArena.tierLabel}
                  </span>
                  <ArrowUpRight
                    className="size-4 text-primary/80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 divide-x divide-white/[0.08] border-t border-white/[0.08] pt-3.5">
                <div className="pr-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">Rapid</p>
                  <p className="mt-1 font-serif text-3xl font-semibold leading-none tabular-nums text-primary">
                    {fideOnlineArena.rapid}
                  </p>
                </div>
                <div className="pl-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">Blitz</p>
                  <p className="mt-1 font-serif text-3xl font-semibold leading-none tabular-nums text-foreground">
                    {fideOnlineArena.blitz}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3 font-mono text-[11px] tracking-[0.14em] text-muted-foreground">
              <span className="text-primary">{fideOnlineArena.statusNote}</span>
              <span className="text-faint">{fideOnlineArena.updateNote}</span>
            </div>
          </a>
        </li>

        {/* 2. Chess.com (codex-ss) — Live Rapid via Chess.com Public API */}
        <li className="py-5 lg:px-6 lg:py-0">
          <a
            href={chessCom.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="OPEN"
            aria-label={`Chess.com (${chessCom.handle}) profile: ${chessComLive ? "Live " : ""}Rapid ${chessComRapid}`}
            className="group flex h-full flex-col justify-between rounded-xl p-1 transition-colors duration-200 hover:bg-[#E2C07D]/[0.04]"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-sans text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                    {chessCom.platform}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] tracking-[0.16em] text-muted-foreground">
                    {chessCom.handle}
                  </p>
                </div>
                <ArrowUpRight
                  className="size-4 shrink-0 text-faint transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </div>

              <div className="mt-5 border-t border-white/[0.08] pt-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">Rapid</p>
                <p className="mt-1 font-serif text-3xl font-semibold leading-none tabular-nums text-primary">
                  {chessComRapid}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3 font-mono text-[11px] tracking-[0.14em] text-muted-foreground">
              <span className={chessComLive ? "text-primary/90" : ""}>
                {chessComLive ? "Live via Chess.com API" : "Rapid Rating"}
              </span>
              <span className="text-faint">Rapid</span>
            </div>
          </a>
        </li>

        {/* 3. Lichess (Sion_Thomas) — Live Rapid via Lichess Public API */}
        <li className="pt-5 lg:pl-6 lg:pt-0">
          <a
            href={lichess.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="OPEN"
            aria-label={`Lichess (${lichess.handle}) profile: ${lichessLive ? "Live " : ""}Rapid ${lichessRapid}, ${lichess.arenaPoints} Arena Pts`}
            className="group flex h-full flex-col justify-between rounded-xl p-1 transition-colors duration-200 hover:bg-[#E2C07D]/[0.04]"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-sans text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                    {lichess.platform}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] tracking-[0.16em] text-muted-foreground">
                    {lichess.handle}
                  </p>
                </div>
                <ArrowUpRight
                  className="size-4 shrink-0 text-faint transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </div>

              <div className="mt-5 border-t border-white/[0.08] pt-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">Rapid</p>
                <p className="mt-1 font-serif text-3xl font-semibold leading-none tabular-nums text-primary">
                  {lichessRapid}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3 font-mono text-[11px] tracking-[0.14em] text-muted-foreground">
              <span className={lichessLive ? "text-primary/90" : ""}>
                {lichessLive ? "Live via Lichess API" : "Rapid Rating"}
              </span>
              <span className="tabular-nums text-primary">{lichess.arenaPoints} Arena Pts</span>
            </div>
          </a>
        </li>
      </ul>

      <div className="relative z-10 mt-6 border-t border-white/[0.08] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.25em] text-primary">
            {chessTournamentParticipation.eyebrow}
          </h4>
          <span className="font-mono text-[11px] tabular-nums uppercase tracking-[0.2em] text-faint">
            {chessTournamentParticipation.total} Tournaments Played
          </span>
        </div>

        <p className="mt-2.5 text-sm font-light leading-relaxed text-muted-foreground">
          {chessTournamentParticipation.summary}
        </p>

        <ul
          aria-label="Chess tournament participation by platform"
          className="mt-4 grid grid-cols-1 divide-y divide-white/[0.08] border-t border-white/[0.08] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        >
          {chessTournamentParticipation.platforms.map((item, idx) => (
            <li
              key={item.platform}
              className={`stat-cell group flex items-center justify-between gap-4 py-3.5 transition-colors duration-200 hover:bg-[#E2C07D]/[0.04] ${
                idx === 0 ? "sm:pr-5" : idx === 1 ? "sm:px-5" : "sm:pl-5"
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

import { memo, useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { chessTelemetry, fetchLivePlatformRatings } from "@/data/chessTelemetry";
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
        className="relative z-10 grid grid-cols-1 gap-4 lg:grid-cols-3"
      >
        {/* 1. FIDE Online Arena (World Chess) — Official ACM Title + Manually Updated Ratings */}
        <li>
          <a
            href={fideOnlineArena.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="OPEN"
            data-tilt-max="2.2"
            aria-label={`FIDE Online Arena (World Chess) profile: Official ${fideOnlineArena.title} (${fideOnlineArena.titleShort}), Rapid ${fideOnlineArena.rapid}, Blitz ${fideOnlineArena.blitz}, manually updated`}
            className="tactile-surface ripple group flex h-full flex-col justify-between rounded-xl border border-[#E2C07D]/45 bg-gradient-to-br from-[#19140C]/94 via-[#0B0B10]/94 to-[#07070B]/96 p-5 shadow-[0_0_28px_-14px_rgba(226,192,125,0.45)] transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-[#E2C07D]/85"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-sans text-base font-semibold text-foreground transition-colors group-hover:text-[#FFF8E8]">
                    {fideOnlineArena.platform}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.18em] text-primary/90">
                    {fideOnlineArena.network} · {fideOnlineArena.title}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-md border border-[#E2C07D]/70 bg-[#E2C07D]/[0.18] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary shadow-[0_0_12px_-3px_rgba(226,192,125,0.5)]">
                    {fideOnlineArena.tierLabel}
                  </span>
                  <ArrowUpRight
                    className="size-4 text-primary/80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 divide-x divide-white/[0.08] rounded-lg border border-white/[0.08] bg-[#060609]/85">
                <div className="px-3.5 py-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">Rapid</p>
                  <p className="mt-1 font-serif text-3xl font-semibold leading-none tabular-nums text-primary">
                    {fideOnlineArena.rapid}
                  </p>
                </div>
                <div className="px-3.5 py-2.5">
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
        <li>
          <a
            href={chessCom.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="OPEN"
            data-tilt-max="2.2"
            aria-label={`Chess.com (${chessCom.handle}) profile: ${chessComLive ? "Live " : ""}Rapid ${chessComRapid}`}
            className="tactile-surface ripple group flex h-full flex-col justify-between rounded-xl border border-white/[0.09] bg-[#08080D]/90 p-5 transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-[#E2C07D]/65 hover:bg-[#0D0C12]/94"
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

              <div className="mt-5 rounded-lg border border-white/[0.08] bg-[#060609]/85 px-4 py-2.5">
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
        <li>
          <a
            href={lichess.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="OPEN"
            data-tilt-max="2.2"
            aria-label={`Lichess (${lichess.handle}) profile: ${lichessLive ? "Live " : ""}Rapid ${lichessRapid}, ${lichess.arenaPoints} Arena Pts`}
            className="tactile-surface ripple group flex h-full flex-col justify-between rounded-xl border border-white/[0.09] bg-[#08080D]/90 p-5 transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-[#E2C07D]/65 hover:bg-[#0D0C12]/94"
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

              <div className="mt-5 rounded-lg border border-white/[0.08] bg-[#060609]/85 px-4 py-2.5">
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
    </div>
  );
});

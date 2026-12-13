/**
 * Single source of truth for chess profile endpoints, fallback ratings, and manually updated FIDE Online Arena ratings.
 * - Chess.com and Lichess Rapid ratings are fetched live client-side from their public APIs.
 * - FIDE Online Arena (World Chess) has no public rating/streak API and is manually updated here.
 */
export const chessTelemetry = {
  fideOnlineArena: {
    platform: "FIDE Online Arena",
    network: "World Chess",
    handle: "@sionthomassamuel",
    /** Manually updated — World Chess / FOA has no public API */
    rapid: 1305,
    /** Manually updated — World Chess / FOA has no public API */
    blitz: 1184,
    title: "Arena Candidate Master",
    titleShort: "ACM",
    tierLabel: "FIDE ACM",
    tierBadge: "ARENA CANDIDATE MASTER (ACM)",
    statusNote: "Official FIDE Online Title",
    updateNote: "Manually updated",
    profileUrl: "https://worldchess.com/@sionthomassamuel",
  },
  chessCom: {
    platform: "Chess.com",
    handle: "codex-ss",
    apiUrl: "https://api.chess.com/pub/player/codex-ss/stats",
    /** Fallback Rapid rating shown before live API response or when offline */
    fallbackRapid: 1316,
    profileUrl: "https://www.chess.com/member/Codex-ss",
  },
  lichess: {
    platform: "Lichess",
    handle: "Sion_Thomas",
    apiUrl: "https://lichess.org/api/user/Sion_Thomas",
    /** Fallback Rapid rating shown before live API response or when offline */
    fallbackRapid: 1477,
    arenaPoints: "2,450+",
    profileUrl: "https://lichess.org/@/Sion_Thomas",
  },
  /** Combined across Chess.com & Lichess */
  combinedOnlineGames: "11,700+",
} as const;

export interface LiveChessRatings {
  chessComRapid: number | null;
  lichessRapid: number | null;
}

let cachedRatingsPromise: Promise<LiveChessRatings> | null = null;

function parsePositiveRating(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : null;
}

export async function fetchLiveChessComRapid(signal?: AbortSignal): Promise<number | null> {
  try {
    const response = await fetch(chessTelemetry.chessCom.apiUrl, {
      signal: signal ?? null,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      chess_rapid?: { last?: { rating?: unknown } };
    };
    return parsePositiveRating(data?.chess_rapid?.last?.rating);
  } catch {
    return null;
  }
}

export async function fetchLiveLichessRapid(signal?: AbortSignal): Promise<number | null> {
  try {
    const response = await fetch(chessTelemetry.lichess.apiUrl, {
      signal: signal ?? null,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      perfs?: { rapid?: { rating?: unknown } };
    };
    return parsePositiveRating(data?.perfs?.rapid?.rating);
  } catch {
    return null;
  }
}

async function fetchFromServerProxy(signal?: AbortSignal): Promise<LiveChessRatings | null> {
  try {
    const response = await fetch("/api/chess-ratings", {
      signal: signal ?? null,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) return null;
    const data = (await response.json()) as {
      chessComRapid?: unknown;
      lichessRapid?: unknown;
    };
    return {
      chessComRapid: parsePositiveRating(data?.chessComRapid),
      lichessRapid: parsePositiveRating(data?.lichessRapid),
    };
  } catch {
    return null;
  }
}

export function fetchLivePlatformRatings(): Promise<LiveChessRatings> {
  if (!cachedRatingsPromise) {
    cachedRatingsPromise = (async () => {
      const proxied = await fetchFromServerProxy();
      let chessComRapid = proxied?.chessComRapid ?? null;
      let lichessRapid = proxied?.lichessRapid ?? null;

      // Fall back to direct public endpoints for any platform not returned by the server proxy
      const [directChessCom, directLichess] = await Promise.all([
        chessComRapid === null ? fetchLiveChessComRapid() : Promise.resolve(chessComRapid),
        lichessRapid === null ? fetchLiveLichessRapid() : Promise.resolve(lichessRapid),
      ]);

      chessComRapid = directChessCom;
      lichessRapid = directLichess;

      if (chessComRapid === null && lichessRapid === null) {
        cachedRatingsPromise = null;
      }
      return { chessComRapid, lichessRapid };
    })();
  }
  return cachedRatingsPromise;
}

/** Exposed for unit tests to reset the in-memory fetch cache between runs. */
export function resetLiveRatingsCache(): void {
  cachedRatingsPromise = null;
}

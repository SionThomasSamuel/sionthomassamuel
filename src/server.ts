import "./lib/error-capture";

import { buildLlmsTxt } from "./data/structuredMetadata";
import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

const SITE_ORIGIN = "https://sionthomassamuel.vercel.app";

const SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_ORIGIN}/</loc>
    <lastmod>2026-12-09</lastmod>
  </url>
</urlset>
`;

const ROBOTS_TXT = `User-agent: *
Allow: /

User-agent: Googlebot
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
# AI / LLM summary: ${SITE_ORIGIN}/llms.txt
`;

const LLMS_TXT = buildLlmsTxt(SITE_ORIGIN);

function handleCrawlerAssets(request: Request): Response | null {
  const { pathname } = new URL(request.url);
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") return null;

  if (pathname === "/sitemap.xml/") {
    return new Response(null, {
      status: 301,
      headers: { location: `${SITE_ORIGIN}/sitemap.xml` },
    });
  }

  if (pathname === "/sitemap.xml") {
    return new Response(method === "HEAD" ? null : SITEMAP_XML, {
      status: 200,
      headers: {
        "content-type": "application/xml; charset=utf-8",
        "cache-control": "public, max-age=3600, must-revalidate",
        "x-content-type-options": "nosniff",
      },
    });
  }

  if (pathname === "/robots.txt") {
    return new Response(method === "HEAD" ? null : ROBOTS_TXT, {
      status: 200,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "public, max-age=3600, must-revalidate",
        "x-content-type-options": "nosniff",
      },
    });
  }

  if (pathname === "/llms.txt") {
    return new Response(method === "HEAD" ? null : LLMS_TXT, {
      status: 200,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "public, max-age=3600, must-revalidate",
        "x-content-type-options": "nosniff",
      },
    });
  }

  return null;
}

const CHESS_COM_STATS_URL = "https://api.chess.com/pub/player/codex-ss/stats";
const LICHESS_USER_URL = "https://lichess.org/api/user/Sion_Thomas";
const RATINGS_CACHE_TTL_MS = 5 * 60 * 1000;

type CachedRatingsPayload = {
  chessComRapid: number | null;
  lichessRapid: number | null;
  fetchedAt: string;
};

let ratingsCache: { expiresAt: number; payload: CachedRatingsPayload } | null = null;

function parseServerRating(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : null;
}

async function fetchUpstreamRapidRatings(): Promise<CachedRatingsPayload> {
  const now = Date.now();
  if (ratingsCache && ratingsCache.expiresAt > now) {
    return ratingsCache.payload;
  }

  const fetchChessCom = async (): Promise<number | null> => {
    try {
      const res = await fetch(CHESS_COM_STATS_URL, {
        headers: {
          Accept: "application/json",
          "User-Agent": "SionThomasSamuelPortfolio/1.0 (https://sionthomassamuel.vercel.app)",
        },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { chess_rapid?: { last?: { rating?: unknown } } };
      return parseServerRating(data?.chess_rapid?.last?.rating);
    } catch {
      return null;
    }
  };

  const fetchLichess = async (): Promise<number | null> => {
    try {
      const res = await fetch(LICHESS_USER_URL, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { perfs?: { rapid?: { rating?: unknown } } };
      return parseServerRating(data?.perfs?.rapid?.rating);
    } catch {
      return null;
    }
  };

  const [chessComRapid, lichessRapid] = await Promise.all([fetchChessCom(), fetchLichess()]);
  const payload: CachedRatingsPayload = {
    chessComRapid,
    lichessRapid,
    fetchedAt: new Date(now).toISOString(),
  };

  if (chessComRapid !== null || lichessRapid !== null) {
    ratingsCache = { expiresAt: now + RATINGS_CACHE_TTL_MS, payload };
  }

  return payload;
}

async function handleApiRoutes(request: Request): Promise<Response | null> {
  const { pathname } = new URL(request.url);
  if (pathname !== "/api/chess-ratings") return null;

  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return new Response(JSON.stringify({ error: "Method Not Allowed" }), {
      status: 405,
      headers: {
        allow: "GET, HEAD",
        "content-type": "application/json; charset=utf-8",
        "x-content-type-options": "nosniff",
      },
    });
  }

  const payload = await fetchUpstreamRapidRatings();
  return new Response(method === "HEAD" ? null : JSON.stringify(payload), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=300, stale-while-revalidate=600",
      "x-content-type-options": "nosniff",
    },
  });
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const crawlerResponse = handleCrawlerAssets(request);
    if (crawlerResponse) return crawlerResponse;

    const apiResponse = await handleApiRoutes(request);
    if (apiResponse) return apiResponse;

    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      const headers = new Headers(normalized.headers);
      if (!headers.has("x-content-type-options")) {
        headers.set("x-content-type-options", "nosniff");
      }
      if (!headers.has("referrer-policy")) {
        headers.set("referrer-policy", "strict-origin-when-cross-origin");
      }
      return new Response(normalized.body, {
        status: normalized.status,
        statusText: normalized.statusText,
        headers,
      });
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};

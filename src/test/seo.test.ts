import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildPortfolioJsonLd } from "@/data/structuredMetadata";
import server from "@/server";

const CANONICAL_ORIGIN = "https://sionthomassamuel.vercel.app";

describe("Search Console & crawler readiness", () => {
  it("ships a clean, valid public/sitemap.xml pointing to the canonical URL", () => {
    const xml = readFileSync(resolve(process.cwd(), "public/sitemap.xml"), "utf8");
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).not.toMatch(/Temporary indexing block|noindex|Disallow|lovable\.app/i);
    expect(xml).toContain(`<loc>${CANONICAL_ORIGIN}/</loc>`);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain("</urlset>");
  });

  it("ships public/robots.txt allowing crawling and declaring the sitemap", () => {
    const robots = readFileSync(resolve(process.cwd(), "public/robots.txt"), "utf8");
    expect(robots).toContain("User-agent: *");
    expect(robots).toContain("Allow: /");
    expect(robots).not.toMatch(/Disallow:\s*\/\s*$/m);
    expect(robots).not.toMatch(/lovable\.app/i);
    expect(robots).toContain(`Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`);
  });

  it("serves /sitemap.xml, /robots.txt, /llms.txt, and trailing-slash redirect from the Worker entry", async () => {
    const sitemapRes = await server.fetch(
      new Request(`${CANONICAL_ORIGIN}/sitemap.xml`, { method: "GET" }),
      {},
      {},
    );
    expect(sitemapRes.status).toBe(200);
    expect(sitemapRes.headers.get("content-type")).toBe("application/xml; charset=utf-8");
    const sitemapBody = await sitemapRes.text();
    expect(sitemapBody).toContain(`<loc>${CANONICAL_ORIGIN}/</loc>`);

    const headRes = await server.fetch(
      new Request(`${CANONICAL_ORIGIN}/sitemap.xml`, { method: "HEAD" }),
      {},
      {},
    );
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get("content-type")).toBe("application/xml; charset=utf-8");

    const slashRes = await server.fetch(
      new Request(`${CANONICAL_ORIGIN}/sitemap.xml/`, { method: "GET" }),
      {},
      {},
    );
    expect(slashRes.status).toBe(301);
    expect(slashRes.headers.get("location")).toBe(`${CANONICAL_ORIGIN}/sitemap.xml`);

    const robotsRes = await server.fetch(
      new Request(`${CANONICAL_ORIGIN}/robots.txt`, { method: "GET" }),
      {},
      {},
    );
    expect(robotsRes.status).toBe(200);
    expect(robotsRes.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain(`Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`);
    expect(robotsText).toContain(`${CANONICAL_ORIGIN}/llms.txt`);

    const llmsRes = await server.fetch(
      new Request(`${CANONICAL_ORIGIN}/llms.txt`, { method: "GET" }),
      {},
      {},
    );
    expect(llmsRes.status).toBe(200);
    expect(llmsRes.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const llmsText = await llmsRes.text();
    expect(llmsText).toContain("HridhAi Hackathon 2026");
    expect(llmsText).toContain("ISOCSEA");
    expect(llmsText).toContain("LogiQuids");
    expect(llmsText).toContain("Four Trials of June League");
    expect(llmsText).toContain("The Codex");
    expect(llmsText).toContain("Model United Nations");
    expect(llmsText).toContain("Diplomathon");
    expect(llmsText).toContain("Graphic Design Contest");
    expect(llmsText).toContain("FOA Rapid 15+10 Preliminary Round");
    expect(llmsText).toContain("Original Thriller Novel");
    expect(llmsText).not.toContain("—");
  });

  it("includes every achievement, olympiad, chess result, 3D leadership role, and Beyond Academics item in Schema.org JSON-LD", () => {
    const jsonLd = buildPortfolioJsonLd({
      siteUrl: `${CANONICAL_ORIGIN}/`,
      ogImageUrl: `${CANONICAL_ORIGIN}/og-image.png`,
      title: "Sion Thomas Samuel | Developer, ACM Chess Player & Builder",
      description: "Portfolio of Sion Thomas Samuel.",
    });
    const serialized = JSON.stringify(jsonLd);
    expect(serialized).toContain("HridhAi Hackathon 2026");
    expect(serialized).toContain("Four Trials of June League");
    expect(serialized).toContain("The Codex");
    expect(serialized).toContain("ISOCSEA");
    expect(serialized).toContain("LogiQuids");
    expect(serialized).toContain("FOA Rapid 15+10 Preliminary Round");
    expect(serialized).toContain("Diplomathon");
    expect(serialized).toContain("Kautuka");
    expect(serialized).toContain("ClauseGuard");
    expect(serialized).toContain('"@type":"ItemList"');
    expect(serialized).not.toContain("—");
  });

  it("sets Vercel as single canonical URL in route metadata while keeping both Search Console verification tags and no noindex", () => {
    const rootSrc = readFileSync(resolve(process.cwd(), "src/routes/__root.tsx"), "utf8");
    const indexSrc = readFileSync(resolve(process.cwd(), "src/routes/index.tsx"), "utf8");

    expect(rootSrc).toContain("o4-2-IMv94YDRLauUBUSyW6iwOYe_YzOd0iw2x739ek");
    expect(indexSrc).toContain("55eFZql_jME43C-LmNkuH5hXqwdZpWNC3ZJkkSeU_sg");

    expect(rootSrc).not.toMatch(/lovable\.app|noindex/i);
    expect(indexSrc).not.toMatch(/lovable\.app|noindex/i);

    expect(rootSrc).toContain(`${CANONICAL_ORIGIN}/sitemap.xml`);
    expect(rootSrc).toContain(`${CANONICAL_ORIGIN}/llms.txt`);
    expect(indexSrc).toContain(`const siteUrl = "${CANONICAL_ORIGIN}/";`);
    expect(indexSrc).toContain('{ name: "twitter:url", content: siteUrl }');
  });
});

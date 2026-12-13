import { chessTelemetry } from "./chessTelemetry";
import {
  achievements,
  beyondActivities,
  chessComAwardsUrl,
  chessRatings,
  chessResults,
  chessStats,
  futureProjects,
  leadership,
  olympiadGrades,
  olympiadTimeline,
  profile,
  showcaseProjects,
  socialLinks,
} from "./portfolio";

export interface ScrapeableEntry {
  category: string;
  name: string;
  summary: string;
}

export interface ScrapeableIndexGroup {
  label: string;
  items: ScrapeableEntry[];
}

/**
 * Pure structured index of every achievement, olympiad medal, chess credential,
 * 3D leadership role, 3D beyond-academics activity, and project.
 * Consumed by Schema.org JSON-LD, the SSR sr-only crawler summary, and /llms.txt
 * so AI systems and search engines can read everything without executing WebGL/3D scenes.
 */
export function getScrapeableAchievementsGroups(): ScrapeableIndexGroup[] {
  const achievementEntries: ScrapeableEntry[] = achievements.map((a) => ({
    category: `Achievement (${a.category})`,
    name: `${a.title}: ${a.result}`,
    summary: [a.org, a.when, ...a.points].filter(Boolean).join(". "),
  }));

  const olympiadEntries: ScrapeableEntry[] = [
    ...olympiadTimeline.map((item) => ({
      category: "Olympiad",
      name: `${item.title} (${item.when}): ${item.medal}`,
      summary: [
        item.body,
        item.chips ? `Subjects: ${item.chips.join(", ")}` : "",
        item.rounds ? item.rounds.map((r) => `${r.label}: ${r.value}`).join(", ") : "",
      ]
        .filter(Boolean)
        .join(". "),
    })),
    ...olympiadGrades.flatMap((g) =>
      g.awards.map((award) => ({
        category: `Olympiad (Grade ${g.grade})`,
        name: `${award.name} (${award.full}): ${award.medal}`,
        summary: `Grade ${g.grade}: ${award.full} (${award.medal}).`,
      })),
    ),
  ];

  const chessEntries: ScrapeableEntry[] = [
    {
      category: "Chess Title",
      name: `FIDE ${chessTelemetry.fideOnlineArena.title} (${chessTelemetry.fideOnlineArena.titleShort})`,
      summary: `${chessTelemetry.fideOnlineArena.statusNote} on ${chessTelemetry.fideOnlineArena.network}. FOA Rapid ${chessTelemetry.fideOnlineArena.rapid}, FOA Blitz ${chessTelemetry.fideOnlineArena.blitz}. ${chessStats.map((s) => `${s.display ?? `${s.value}${s.suffix}`} ${s.label}`).join("; ")}.`,
    },
    ...chessResults.map((r) => ({
      category: "Chess Tournament",
      name: `${r.title}: ${r.result} (${r.count})`,
      summary: `${r.title} (${r.result}, ${r.count}). More Chess.com awards: ${chessComAwardsUrl}`,
    })),
  ];

  const leadershipEntries: ScrapeableEntry[] = leadership.map((role) => ({
    category: "Leadership",
    name: `${role.role}, ${role.name} (${role.metric} ${role.metricLabel})`,
    summary: role.body,
  }));

  const beyondEntries: ScrapeableEntry[] = beyondActivities.map((item) => ({
    category: "Beyond Academics",
    name: `${item.title} (${item.subtitle})`,
    summary: [item.body, item.tags ? `Focus: ${item.tags.join(", ")}` : ""].filter(Boolean).join(". "),
  }));

  const projectEntries: ScrapeableEntry[] = [
    ...showcaseProjects.map((p) => ({
      category: "Featured Project",
      name: `${p.title} (${p.badge})`,
      summary: `${p.subtitle}. ${p.summary}. Links: ${p.links.map((l) => `${l.label}: ${l.href}`).join(", ")}`,
    })),
    ...futureProjects.map((fp) => ({
      category: "In Progress",
      name: `${fp.title} (${fp.status})`,
      summary: [fp.description, fp.latestUpdate].filter(Boolean).join(". "),
    })),
  ];

  return [
    { label: "Flagship Achievements", items: achievementEntries },
    { label: "Olympiad Medals & Rankings", items: olympiadEntries },
    { label: "Chess Title & Tournament Results", items: chessEntries },
    { label: "Leadership & Communities", items: leadershipEntries },
    { label: "Beyond Academics", items: beyondEntries },
    { label: "Projects & Writing", items: projectEntries },
  ];
}

export function buildPortfolioJsonLd(params: {
  siteUrl: string;
  ogImageUrl: string;
  title: string;
  description: string;
}) {
  const { siteUrl, ogImageUrl, title, description } = params;
  const groups = getScrapeableAchievementsGroups();
  const flatItems = groups.flatMap((g) => g.items);

  const awards: string[] = [
    ...achievements.map((a) => `${a.title}: ${a.result} (${a.org})`),
    ...olympiadTimeline.map((o) => `${o.title} (${o.when}): ${o.medal} (${o.body})`),
    `FIDE ${chessTelemetry.fideOnlineArena.title} (${chessTelemetry.fideOnlineArena.titleShort}) on ${chessTelemetry.fideOnlineArena.network}`,
    ...chessResults.map((r) => `${r.title}: ${r.result} (${r.count})`),
    ...leadership.map((l) => `${l.role}, ${l.name}: ${l.metric} ${l.metricLabel}`),
    ...beyondActivities.map((b) => `${b.title}: ${b.subtitle}`),
  ];

  const sameAs = socialLinks.map((l) => l.href);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}#website`,
        url: siteUrl,
        name: profile.name,
        description,
        inLanguage: "en",
      },
      {
        "@type": "ProfilePage",
        "@id": `${siteUrl}#profile`,
        url: siteUrl,
        name: title,
        isPartOf: { "@id": `${siteUrl}#website` },
        mainEntity: { "@id": `${siteUrl}#person` },
        hasPart: { "@id": `${siteUrl}#achievements-list` },
      },
      {
        "@type": "Person",
        "@id": `${siteUrl}#person`,
        name: profile.name,
        url: siteUrl,
        image: ogImageUrl,
        description: profile.description,
        jobTitle: "Developer & FIDE Arena Candidate Master (ACM)",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Hyderabad",
          addressRegion: "Telangana",
          addressCountry: "India",
        },
        knowsAbout: [
          ...profile.identities,
          "Python",
          "FastAPI",
          "SQLite",
          "Retrieval-Augmented Generation",
          "TypeScript",
          "React",
          "Three.js",
          "Competitive Chess",
        ],
        award: awards,
        affiliation: leadership.map((l) => ({
          "@type": "Organization",
          name: l.name,
          description: `${l.role}: ${l.body}`,
        })),
        sameAs,
      },
      {
        "@type": "ItemList",
        "@id": `${siteUrl}#achievements-list`,
        name: `${profile.name}: Complete Achievements, Olympiads, Chess, Leadership & Projects`,
        numberOfItems: flatItems.length,
        itemListElement: flatItems.map((entry, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "Thing",
            name: entry.name,
            additionalType: entry.category,
            description: entry.summary,
          },
        })),
      },
    ],
  };
}

export function buildLlmsTxt(siteOrigin: string): string {
  const origin = siteOrigin.replace(/\/$/, "");
  const groups = getScrapeableAchievementsGroups();

  const lines: string[] = [
    `# ${profile.name}`,
    "",
    `> ${profile.description}`,
    "",
    `- Website: ${origin}/`,
    `- Location: ${profile.city}`,
    `- Statement: ${profile.statement}`,
    `- Chess.com Awards: ${chessComAwardsUrl}`,
    ...socialLinks.map((l) => `- ${l.label}: ${l.href}`),
    "",
    "## Chess Ratings Reference",
    ...chessRatings.map((r) => `- ${r.platform} (${r.timeControl}): ${r.rating} (${r.href})`),
    `- FIDE Online Arena Blitz: ${chessTelemetry.fideOnlineArena.blitz}`,
    "",
  ];

  for (const group of groups) {
    lines.push(`## ${group.label}`);
    for (const item of group.items) {
      lines.push(`- **${item.name}**: ${item.summary}`);
    }
    lines.push("");
  }

  return `${lines.join("\n").trim()}\n`;
}

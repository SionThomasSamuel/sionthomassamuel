import { describe, expect, it } from "vitest";
import {
  aboutPillars,
  achievements,
  beyondActivities,
  chessResults,
  chessStats,
  futureProjects,
  heroStats,
  identitySpotlights,
  leadership,
  olympiadTimeline,
  profile,
} from "./portfolio";

describe("Tournament facts", () => {
  it("records FOA Rapid 15+10 Preliminary Round, Sportopia tournaments, and LWS Championship Nov accurately", () => {
    expect(chessResults.filter((result) => result.title === "LWS Championship Nov")).toEqual([
      { title: "LWS Championship Nov", result: "3rd Place", count: "×1" },
    ]);
    expect(chessResults).toContainEqual({
      title: "FOA Rapid 15+10 Preliminary Round",
      result: "1st Place",
      count: "×1",
    });
    expect(chessResults).toContainEqual({
      title: "1st & 4th Sportopia Tournaments",
      result: "1st Place",
      count: "×2",
    });
    expect(chessResults).toContainEqual({
      title: "3rd Sportopia Tournament",
      result: "3rd Place",
      count: "×1",
    });
  });
});

describe("Privacy, Hyderabad, and official ACM title integrity", () => {
  it("removes all age and school references while keeping Hyderabad", () => {
    expect("age" in profile).toBe(false);
    expect("school" in profile).toBe(false);
    expect(profile.city).toContain("Hyderabad");

    const serialized = JSON.stringify({
      profile,
      heroStats,
      aboutPillars,
      identitySpotlights,
      achievements,
      olympiadTimeline,
      chessStats,
      chessResults,
      leadership,
      beyondActivities,
      futureProjects,
    });

    expect(serialized).not.toMatch(/gaudium/i);
    expect(serialized).not.toMatch(/\bschool\b/i);
    expect(serialized).not.toMatch(/\btgs\b/i);
    expect(serialized).not.toMatch(/\b13[-\s]*year/i);
    expect(serialized).not.toMatch(/interviews by teachers/i);
    expect(serialized).toContain("Hyderabad");
  });

  it("showcases official FIDE ACM status in chessStats and removes Road to ACM from futureProjects", () => {
    const acmStat = chessStats.find((stat) => stat.display === "ACM");
    expect(acmStat).toBeDefined();
    expect(acmStat?.label).toBe("FIDE Arena Title");

    expect(futureProjects).toHaveLength(1);
    expect(futureProjects[0]?.id).toBe("original-thriller-novel");
    expect(futureProjects.some((p) => /acm|fide online arena/i.test(p.title))).toBe(false);
  });
});
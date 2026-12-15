import { describe, expect, it } from "vitest";
import {
  aboutPillars,
  achievements,
  beyondActivities,
  chessResults,
  chessStats,
  chessTournamentParticipation,
  futureProjects,
  heroStats,
  identitySpotlights,
  leadership,
  olympiadTimeline,
  profile,
} from "./portfolio";

describe("Tournament facts", () => {
  it("records FOA Rapid 15+10 Preliminary Round, Sportopia tournaments, LWS Championship Nov, and online tournament results accurately", () => {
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
    expect(chessResults).toContainEqual({
      title: "Gaudium Inter-arena",
      result: "1st Place",
      count: "×1",
    });
    expect(chessResults).toContainEqual({
      title: "Grand Gaudium Sportopia Arena",
      result: "1st Place",
      count: "×1",
    });
    expect(chessResults).toContainEqual({
      title: "1/0 Chess.com Bullet Arena",
      result: "1st Place",
      count: "×1",
    });
    expect(chessResults).toContainEqual({
      title: "Chess.com Swiss Blitz Tournament",
      result: "1st Place",
      count: "×1",
    });
    expect(chessResults).toContainEqual({
      title: "Chess.com Swiss Bullet Tournament",
      result: "1st Place",
      count: "×2",
    });
    expect(chessResults).toContainEqual({
      title: "102 Member Celebration Arena",
      result: "1st Place",
      count: "×1",
    });
    expect(chessResults).toContainEqual({
      title: "3 Check Fun Blitz Arena",
      result: "1st Place",
      count: "×1",
    });
    expect(chessResults).toContainEqual({
      title: "Chess.com Swiss Rapid Tournament",
      result: "2nd Place",
      count: "×1",
    });
    expect(chessResults).toContainEqual({
      title: "Chess.com Bullet Arena",
      result: "3rd Place",
      count: "×1",
    });
    expect(chessResults).toContainEqual({
      title: "UCN Community Blitz Arena",
      result: "2nd Place",
      count: "×1",
    });
    expect(chessResults).toContainEqual({
      title: "Chess.com Blitz Arena",
      result: "2nd Place",
      count: "×1",
    });
    expect(chessResults).toContainEqual({
      title: "Chess.com Blitz Arena",
      result: "3rd Place",
      count: "×1",
    });
  });

  it("records tournament participation counts across Chess.com, Lichess, and World Chess", () => {
    expect(chessTournamentParticipation.total).toBe(917);
    expect(chessTournamentParticipation.platforms).toEqual([
      { platform: "World Chess", count: 17, label: "Tournaments" },
      { platform: "Chess.com", count: 134, label: "Chess tournaments" },
      { platform: "Lichess", count: 766, label: "Tournaments" },
    ]);
  });
});

describe("Privacy, Hyderabad, and official ACM title integrity", () => {
  it("removes all age and school references while keeping Hyderabad", () => {
    expect("age" in profile).toBe(false);
    expect("school" in profile).toBe(false);
    expect(profile.city).toContain("Hyderabad");

    const serializedWithoutChessResults = JSON.stringify({
      profile,
      heroStats,
      aboutPillars,
      identitySpotlights,
      achievements,
      olympiadTimeline,
      chessStats,
      chessTournamentParticipation,
      leadership,
      beyondActivities,
      futureProjects,
    });

    const serializedAll = JSON.stringify({
      serializedWithoutChessResults,
      chessResults,
    });

    expect(serializedWithoutChessResults).not.toMatch(/gaudium/i);
    expect(serializedAll).not.toMatch(/\bschool\b/i);
    expect(serializedAll).not.toMatch(/\btgs\b/i);
    expect(serializedAll).not.toMatch(/\b13[-\s]*year/i);
    expect(serializedAll).not.toMatch(/interviews by teachers/i);
    expect(serializedAll).toContain("Hyderabad");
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
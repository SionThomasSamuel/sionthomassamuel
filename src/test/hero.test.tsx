import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Hero } from "@/components/portfolio/Hero";
import { Navigation } from "@/components/portfolio/Navigation";
import { profile } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Hero", () => {
  it("exposes Sion Thomas Samuel as one continuous h1 string for SEO and screen readers", () => {
    const { container } = render(<Hero />);
    const heading = screen.getByRole("heading", { level: 1, name: "Sion Thomas Samuel" });

    expect(heading).toHaveAttribute("aria-label", "Sion Thomas Samuel");
    expect(heading.textContent).toBe("Sion Thomas Samuel");

    const animatedLetters = container.querySelectorAll("h1 .letter");
    expect(animatedLetters.length).toBeGreaterThan(0);
    animatedLetters.forEach((el) => {
      expect(el).toHaveAttribute("aria-hidden", "true");
    });
  });

  it("keeps the 4-stat grid and omits duplicate brand logos, secondary highlight cards, rainbow glow borders, and 3D overlay controls", () => {
    const { container } = render(<Hero />);

    expect(container.querySelectorAll(".stat-cell")).toHaveLength(4);
    expect(container.querySelectorAll(".official-brand-mark")).toHaveLength(0);
    expect(container.querySelectorAll(".hero-3d")).toHaveLength(0);
    expect(container.querySelectorAll(".monogram-surface")).toHaveLength(0);
    expect(container.querySelectorAll(".glow-border")).toHaveLength(0);
    expect(container.querySelectorAll(".monogram-controls")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: /pause|reset/i })).not.toBeInTheDocument();
    expect(screen.queryByText("HridhAi Hackathon")).not.toBeInTheDocument();
    expect(screen.queryByText("The Codex")).not.toBeInTheDocument();
  });

  it("renders primary statement and description immediately without typewriter lag and wires the Index shortcut", () => {
    const openPaletteSpy = vi.fn();
    window.addEventListener("sts:open-command-palette", openPaletteSpy);

    render(<Hero />);

    expect(screen.getByText(profile.statement)).toBeInTheDocument();
    expect(screen.getByText(profile.description)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Open universal command index/i }));
    expect(openPaletteSpy).toHaveBeenCalledOnce();
    window.removeEventListener("sts:open-command-palette", openPaletteSpy);
  });
});

describe("Navigation", () => {
  it("renders one floating frosted pill with a single monogram, chapters 01-08, GitHub/Chess.com/Lichess/World Chess icons, and zero JustChess links", () => {
    const { container } = render(<Navigation />);

    expect(container.querySelectorAll(".official-brand-mark")).toHaveLength(1);
    for (const num of ["01", "02", "03", "04", "05", "06", "07", "08"]) {
      expect(screen.getAllByText(num).length).toBeGreaterThan(0);
    }
    expect(screen.getByRole("link", { name: /GitHub/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Chess\.com/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Lichess/i })).toBeInTheDocument();
    const worldChessLink = screen.getByRole("link", { name: /World Chess/i });
    expect(worldChessLink).toBeInTheDocument();
    expect(worldChessLink).toHaveAttribute("href", "https://worldchess.com/@sionthomassamuel");
    expect(screen.queryByRole("link", { name: /JustChess/i })).not.toBeInTheDocument();
  });

  it("renders the Swiss-watch Chapter Scroll-Morphing Waypoint Rail with 01-08 chapters, smooth scrollIntoView, and tactile switch SFX", () => {
    const switchSpy = vi.spyOn(soundEngine, "playMechanicalSwitch");
    const scrollIntoViewMock = vi.fn();

    render(
      <>
        <Navigation />
        <section id="home" />
        <section id="chess" />
        <section id="projects" />
      </>,
    );

    const chessSection = document.getElementById("chess");
    if (chessSection) chessSection.scrollIntoView = scrollIntoViewMock;

    const rail = screen.getByRole("complementary", { name: "Chapter scroll waypoint rail" });
    const links = within(rail).getAllByRole("link");
    expect(links).toHaveLength(8);
    expect(links[0]).toHaveAttribute("data-active", "true");
    expect(links[0]).toHaveAttribute("aria-current", "location");

    // Verify short horological labels exist
    expect(within(rail).getAllByText("02 · WORK").length).toBeGreaterThanOrEqual(1);
    expect(within(rail).getAllByText("05 · CHESS").length).toBeGreaterThanOrEqual(1);
    expect(within(rail).getAllByText("08 · NEXT").length).toBeGreaterThanOrEqual(1);

    // Clicking 05 Chess smoothly scrolls, morphs active state, and fires mechanical switch SFX
    const chessWaypoint = within(rail).getByRole("link", { name: /Jump to chapter 05: Chess/i });
    fireEvent.click(chessWaypoint);

    expect(chessWaypoint).toHaveAttribute("data-active", "true");
    expect(chessWaypoint).toHaveAttribute("aria-current", "location");
    expect(links[0]).toHaveAttribute("data-active", "false");
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
    expect(switchSpy).toHaveBeenCalledTimes(1);
  });
});

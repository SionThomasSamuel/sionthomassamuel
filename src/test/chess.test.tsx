import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChessBoard } from "@/components/portfolio/ChessBoard";
import { Chess } from "@/components/portfolio/Sections";
import { resetLiveRatingsCache } from "@/data/chessTelemetry";
import server from "@/server";
import {
  applyMove,
  fenToBoard,
  getLegalMoves,
  isCheckmate,
  SIGNATURE_PUZZLE,
  STANDARD_FEN,
} from "@/lib/chess";

afterEach(() => {
  cleanup();
  resetLiveRatingsCache();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Chess rules & Opera Game puzzle verification", () => {
  it("verifies Morphy's Opera Game 1. Qb8+! Nxb8 2. Rd8# is a unique forced mate in 2", () => {
    const initial = fenToBoard(SIGNATURE_PUZZLE.fen);
    expect(getLegalMoves(initial, "b3", "w")).toContain("b8");

    const afterQb8 = applyMove(initial, "b3", "b8");
    const blackMoves: string[] = [];
    for (const [sq, piece] of Object.entries(afterQb8)) {
      if (piece.color === "b") {
        for (const target of getLegalMoves(afterQb8, sq, "b")) {
          blackMoves.push(`${sq}-${target}`);
        }
      }
    }
    expect(blackMoves).toEqual(["d7-b8"]);

    const afterNxb8 = applyMove(afterQb8, "d7", "b8");
    expect(getLegalMoves(afterNxb8, "d1", "w")).toContain("d8");

    const afterRd8 = applyMove(afterNxb8, "d1", "d8");
    expect(isCheckmate(afterRd8, "b")).toBe(true);
  });

  it("computes standard starting legal moves accurately", () => {
    const start = fenToBoard(STANDARD_FEN);
    expect(Object.keys(start)).toHaveLength(32);
    expect(getLegalMoves(start, "e2", "w").sort()).toEqual(["e3", "e4"]);
    expect(getLegalMoves(start, "g1", "w").sort()).toEqual(["f3", "h3"]);
  });
});

describe("Interactive ChessBoard component", () => {
  it("solves the default Tactical Puzzle with instant feedback and forced reply", () => {
    vi.useFakeTimers();
    const { container } = render(<ChessBoard />);

    expect(container.querySelectorAll("[data-square]")).toHaveLength(64);
    expect(screen.getByText(/White to move\. Find the winning tactic/i)).toBeInTheDocument();

    // Try an incorrect legal move first (e.g., Qb3 -> b4)
    fireEvent.click(container.querySelector('[data-square="b3"]')!);
    fireEvent.click(container.querySelector('[data-square="b4"]')!);
    expect(screen.getByText(/Not the winning tactic/i)).toBeInTheDocument();

    // Play the winning Queen sacrifice: Qb3 -> b8
    fireEvent.click(container.querySelector('[data-square="b3"]')!);
    fireEvent.click(container.querySelector('[data-square="b8"]')!);
    expect(screen.getByText(/1\. Qb8\+! Black must capture/i)).toBeInTheDocument();

    // Advance timer for forced Black reply 1... Nxb8
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText(/opens the d-file/i)).toBeInTheDocument();

    // Deliver checkmate: Rd1 -> d8
    fireEvent.click(container.querySelector('[data-square="d1"]')!);
    fireEvent.click(container.querySelector('[data-square="d8"]')!);
    expect(screen.getByText(/Checkmate! 2\. Rd8#/i)).toBeInTheDocument();
  });

  it("keeps pieces selected across full browser pointerDown -> pointerUp -> click sequences and moves cleanly", () => {
    vi.useFakeTimers();
    const { container } = render(<ChessBoard />);

    const b3 = container.querySelector('[data-square="b3"]')!;
    const b8 = container.querySelector('[data-square="b8"]')!;

    // Full real-browser mouse click on Queen at b3 (previously double-toggled and deselected!)
    fireEvent.pointerDown(b3, { button: 0, pointerId: 1, clientX: 100, clientY: 200 });
    fireEvent.pointerUp(window, { button: 0, pointerId: 1, clientX: 100, clientY: 200 });
    fireEvent.click(b3);

    expect(b3.className).toContain("chess-sq-selected");
    expect(b8).toHaveAttribute("aria-label", expect.stringContaining("legal move"));

    // Clicking destination square b8 with full pointerDown -> pointerUp -> click commits 1. Qb8+!
    fireEvent.pointerDown(b8, { button: 0, pointerId: 2, clientX: 100, clientY: 40 });
    fireEvent.pointerUp(window, { button: 0, pointerId: 2, clientX: 100, clientY: 40 });
    fireEvent.click(b8);

    expect(screen.getByText(/1\. Qb8\+! Black must capture/i)).toBeInTheDocument();

    // Clicking an already-selected piece a second time deselects it cleanly
    act(() => {
      vi.advanceTimersByTime(500);
    });
    const d1 = container.querySelector('[data-square="d1"]')!;
    fireEvent.pointerDown(d1, { button: 0, pointerId: 3, clientX: 140, clientY: 260 });
    fireEvent.pointerUp(window, { button: 0, pointerId: 3, clientX: 140, clientY: 260 });
    fireEvent.click(d1);
    expect(d1.className).toContain("chess-sq-selected");

    fireEvent.pointerDown(d1, { button: 0, pointerId: 4, clientX: 140, clientY: 260 });
    fireEvent.pointerUp(window, { button: 0, pointerId: 4, clientX: 140, clientY: 260 });
    fireEvent.click(d1);
    expect(d1.className).not.toContain("chess-sq-selected");
  });

  it("supports Hint, Solution, Flip Board, Reset Board, and Free Play mode", async () => {
    vi.useFakeTimers();
    const { container } = render(<ChessBoard />);

    // Flip board reverses top-left square from a8 to h1
    const firstBeforeFlip = container.querySelector("[data-square]")?.getAttribute("data-square");
    expect(firstBeforeFlip).toBe("a8");
    fireEvent.click(screen.getByRole("button", { name: /Flip Board/i }));
    const firstAfterFlip = container.querySelector("[data-square]")?.getAttribute("data-square");
    expect(firstAfterFlip).toBe("h1");

    // Hint selects b3 and displays tactical guidance
    fireEvent.click(screen.getByRole("button", { name: /^Hint$/i }));
    expect(screen.getByText(/queen sacrifice on the 8th rank/i)).toBeInTheDocument();

    // Solution plays out the checkmate
    fireEvent.click(screen.getByRole("button", { name: /Solution/i }));
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    expect(screen.getByText(/Solution: 1\. Qb8\+! Nxb8 2\. Rd8#/i)).toBeInTheDocument();

    // Reset restores initial puzzle prompt
    fireEvent.click(screen.getByRole("button", { name: /Reset Board/i }));
    expect(screen.getByText(/White to move\. Find the winning tactic/i)).toBeInTheDocument();

    // Switch to Free Play vs Stockfish (defaults to White vs Club)
    fireEvent.click(screen.getByRole("tab", { name: /Free Play/i }));
    expect(screen.getByRole("heading", { name: /Free Play vs Stockfish/i })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: /Choose your piece color/i })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: /Stockfish difficulty level/i })).toBeInTheDocument();

    // Change Stockfish difficulty level
    fireEvent.click(screen.getByRole("button", { name: /^Beginner$/i }));
    expect(screen.getByRole("button", { name: /^Beginner$/i })).toHaveAttribute("aria-pressed", "true");

    // Play White move e2 -> e4 and verify Stockfish responds as Black
    fireEvent.click(container.querySelector('[data-square="e2"]')!);
    fireEvent.click(container.querySelector('[data-square="e4"]')!);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText(/Stockfish played .*\. Your move as White/i)).toBeInTheDocument();

    // Undo rewinds the exchange back to White's turn
    fireEvent.click(screen.getByRole("button", { name: /Undo Move/i }));
    expect(screen.getByText(/Your move as White/i)).toBeInTheDocument();

    // Pick Black — board flips to Black's perspective and Stockfish opens as White
    fireEvent.click(screen.getByRole("button", { name: /^Black$/i }));
    expect(container.querySelector("[data-square]")?.getAttribute("data-square")).toBe("h1");
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText(/Stockfish played .*\. Your move as Black/i)).toBeInTheDocument();
  });

  it("renders Section 05 with live Chess.com & Lichess Rapid API ratings, manual FOA card, combined 11,700+ games note, and transparency disclaimer", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith("/api/chess-ratings")) {
        return new Response(
          JSON.stringify({ chessComRapid: 1328, lichessRapid: 1492, fetchedAt: "2026-12-13T00:00:00.000Z" }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
      return new Response("Not Found", { status: 404 });
    });

    render(<Chess />);
    expect(screen.getByRole("group", { name: /Interactive 8 by 8 chessboard/i })).toBeInTheDocument();
    expect(screen.getByText("Online games played")).toBeInTheDocument();
    expect(screen.getByText("Chess.com & Lichess combined")).toBeInTheDocument();
    expect(screen.getByText("Tournament podiums")).toBeInTheDocument();
    expect(screen.getByText("Lichess Arena points")).toBeInTheDocument();
    expect(screen.getByText("FIDE Arena Title")).toBeInTheDocument();
    expect(screen.getByText("ACM")).toBeInTheDocument();
    expect(screen.queryByText(/School team/i)).not.toBeInTheDocument();
    expect(screen.getByText("Tournament results")).toBeInTheDocument();
    const tournamentList = screen.getByRole("list", { name: "Tournament results list" });
    expect(tournamentList.className).toContain("overflow-y-auto");
    expect(screen.getByText("FOA Rapid 15+10 Preliminary Round")).toBeInTheDocument();
    expect(screen.getByText("1st & 4th Sportopia Tournaments")).toBeInTheDocument();
    expect(screen.getByText("LWS Championship Nov")).toBeInTheDocument();
    expect(screen.getByText("3rd Sportopia Tournament")).toBeInTheDocument();

    const awardsLink = screen.getByRole("link", {
      name: /See more online tournament results from Chess\.com/i,
    });
    expect(awardsLink).toHaveAttribute("href", "https://www.chess.com/member/codex-ss/awards");
    expect(awardsLink).toHaveAttribute("target", "_blank");
    expect(awardsLink).toHaveAttribute("rel", "noopener noreferrer");

    expect(
      screen.getByText(/Arena Candidate Master \(ACM\) is an official FIDE Online Arena title via World Chess/i),
    ).toBeInTheDocument();

    const ratingsList = screen.getByRole("list", { name: "Multi-platform chess ratings" });

    await waitFor(() => {
      expect(ratingsList).toHaveTextContent("1328");
      expect(ratingsList).toHaveTextContent("1492");
    });

    expect(fetchSpy).toHaveBeenCalledWith("/api/chess-ratings", expect.anything());

    const foaLink = within(ratingsList).getByRole("link", { name: /FIDE Online Arena/i });
    expect(foaLink).toHaveAttribute("href", "https://worldchess.com/@sionthomassamuel");
    expect(foaLink).toHaveTextContent("1305");
    expect(foaLink).toHaveTextContent("1184");
    expect(foaLink).toHaveTextContent("FIDE ACM");
    expect(foaLink).toHaveTextContent("Arena Candidate Master");
    expect(foaLink).toHaveTextContent("Official FIDE Online Title");
    expect(foaLink).not.toHaveTextContent(/ACM Streak/i);

    const chessComLink = within(ratingsList).getByRole("link", { name: /Chess\.com \(codex-ss\)/i });
    expect(chessComLink).toHaveAttribute("href", "https://www.chess.com/member/Codex-ss");
    expect(chessComLink).toHaveTextContent("1328");
    expect(chessComLink).toHaveTextContent("Live via Chess.com API");
    expect(chessComLink).not.toHaveTextContent(/Blitz/i);
    expect(chessComLink).not.toHaveTextContent(/11,700/);

    const lichessLink = within(ratingsList).getByRole("link", { name: /Lichess \(Sion_Thomas\)/i });
    expect(lichessLink).toHaveAttribute("href", "https://lichess.org/@/Sion_Thomas");
    expect(lichessLink).toHaveTextContent("1492");
    expect(lichessLink).toHaveTextContent("Live via Lichess API");
    expect(lichessLink).toHaveTextContent("2,450+ Arena Pts");
    expect(lichessLink).not.toHaveTextContent(/Blitz/i);
  });

  it("proxies live Chess.com and Lichess ratings via GET /api/chess-ratings on the server", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("api.chess.com/pub/player/codex-ss/stats")) {
        return new Response(JSON.stringify({ chess_rapid: { last: { rating: 1344 } } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("lichess.org/api/user/Sion_Thomas")) {
        return new Response(JSON.stringify({ perfs: { rapid: { rating: 1501 } } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response("Not Found", { status: 404 });
    });

    const res = await server.fetch(new Request("https://sionthomassamuel.vercel.app/api/chess-ratings"), {}, {});
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    const json = (await res.json()) as { chessComRapid: number | null; lichessRapid: number | null };
    expect(json.chessComRapid).toBe(1344);
    expect(json.lichessRapid).toBe(1501);
  });
});

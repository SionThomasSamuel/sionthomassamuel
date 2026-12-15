import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChessBoard } from "@/components/portfolio/ChessBoard";
import { Chess } from "@/components/portfolio/Sections";
import { resetLiveRatingsCache } from "@/data/chessTelemetry";
import server from "@/server";
import {
  applyMove,
  CHESS_PUZZLES,
  computeMaterialState,
  fenToBoard,
  getLegalMoves,
  isCheckmate,
  SIGNATURE_PUZZLE,
  STANDARD_FEN,
} from "@/lib/chess";

afterEach(() => {
  cleanup();
  resetLiveRatingsCache();
  window.localStorage.clear();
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

  it("mathematically verifies all 5 puzzles in CHESS_PUZZLES have unique forced replies and mate in 2", () => {
    expect(CHESS_PUZZLES).toHaveLength(5);

    for (const puzzle of CHESS_PUZZLES) {
      const initial = fenToBoard(puzzle.fen);
      const step0 = puzzle.steps[0];
      const step1 = puzzle.steps[1];
      expect(step0).toBeDefined();
      expect(step1).toBeDefined();
      if (!step0 || !step1 || !step0.replyFrom || !step0.replyTo) continue;

      expect(getLegalMoves(initial, step0.playerFrom, "w")).toContain(step0.playerTo);

      const afterMove1 = applyMove(initial, step0.playerFrom, step0.playerTo);
      const blackReplies: string[] = [];
      for (const [sq, piece] of Object.entries(afterMove1)) {
        if (piece.color === "b") {
          for (const target of getLegalMoves(afterMove1, sq, "b")) {
            blackReplies.push(`${sq}-${target}`);
          }
        }
      }
      expect(blackReplies, `Unique forced reply for ${puzzle.id}`).toEqual([
        `${step0.replyFrom}-${step0.replyTo}`,
      ]);

      const afterReply = applyMove(afterMove1, step0.replyFrom, step0.replyTo);
      expect(getLegalMoves(afterReply, step1.playerFrom, "w")).toContain(step1.playerTo);

      const afterMove2 = applyMove(afterReply, step1.playerFrom, step1.playerTo);
      expect(isCheckmate(afterMove2, "b"), `Checkmate for ${puzzle.id}`).toBe(true);
    }
  });

  it("computes captured pieces and material balance cleanly", () => {
    const startMat = computeMaterialState(fenToBoard(STANDARD_FEN));
    expect(startMat.whiteAdvantage).toBe(0);
    expect(startMat.capturedByWhite).toEqual([]);
    expect(startMat.capturedByBlack).toEqual([]);

    // Remove Black's queen (d8) and White's pawn (e2) => White is +8 ahead
    const mid = fenToBoard(STANDARD_FEN);
    delete mid["d8"];
    delete mid["e2"];
    const midMat = computeMaterialState(mid);
    expect(midMat.whiteAdvantage).toBe(8);
    expect(midMat.capturedByWhite).toEqual(["q"]);
    expect(midMat.capturedByBlack).toEqual(["p"]);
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

  it("lifts touch-dragged chess pieces upward by 56px so fingers never obscure target squares", () => {
    const { container } = render(<ChessBoard />);
    const b3 = container.querySelector('[data-square="b3"]') as HTMLElement;
    const b8 = container.querySelector('[data-square="b8"]') as HTMLElement;

    const createPointerEvt = (
      type: string,
      opts: { clientX: number; clientY: number; pointerId: number; pointerType: string },
    ) => {
      const evt = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        button: 0,
        clientX: opts.clientX,
        clientY: opts.clientY,
      });
      Object.defineProperty(evt, "pointerId", { value: opts.pointerId });
      Object.defineProperty(evt, "pointerType", { value: opts.pointerType });
      return evt;
    };

    const originalElementFromPoint = document.elementFromPoint;
    const elementFromPointSpy = vi.fn((_x: number, y: number) => (y <= 100 ? b8 : b3));
    Object.defineProperty(document, "elementFromPoint", {
      value: elementFromPointSpy,
      configurable: true,
    });

    try {
      // Touch press on b3 at y=220 and drag finger to y=140 -> lifted target is y=84 (hits b8!)
      fireEvent(
        b3,
        createPointerEvt("pointerdown", {
          pointerId: 7,
          pointerType: "touch",
          clientX: 100,
          clientY: 220,
        }),
      );
      fireEvent(
        window,
        createPointerEvt("pointermove", {
          pointerId: 7,
          pointerType: "touch",
          clientX: 100,
          clientY: 140,
        }),
      );

      const ghost = document.body.querySelector('[data-drag-ghost="true"]');
      expect(ghost).not.toBeNull();
      expect(ghost).toHaveAttribute("data-touch-lifted", "true");
      expect(elementFromPointSpy).toHaveBeenCalledWith(100, 140 - 56);

      fireEvent(
        window,
        createPointerEvt("pointerup", {
          pointerId: 7,
          pointerType: "touch",
          clientX: 100,
          clientY: 140,
        }),
      );

      expect(screen.getByText(/1\. Qb8\+! Black must capture/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Next puzzle" }).className).toContain("size-11");
    } finally {
      Object.defineProperty(document, "elementFromPoint", {
        value: originalElementFromPoint,
        configurable: true,
      });
    }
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

    // Free Play exposes SAN move history, material balance, and Copy PGN control
    expect(screen.getByLabelText("Captured pieces and material advantage")).toHaveTextContent("Even");
    expect(screen.getByLabelText("Move history")).toHaveTextContent("1.");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    const copyPgnBtn = screen.getByRole("button", { name: /Copy PGN/i });
    expect(copyPgnBtn).toBeEnabled();
    fireEvent.click(copyPgnBtn);
    await act(async () => {
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/1\.\s/));
    expect(screen.getByRole("button", { name: /Copied PGN/i })).toBeInTheDocument();
  });

  it("navigates the multi-puzzle gallery and persists solved puzzle streak in localStorage", () => {
    vi.useFakeTimers();
    const { container } = render(<ChessBoard />);

    expect(screen.getByRole("heading", { name: "The Opera Game Finish" })).toBeInTheDocument();
    expect(screen.getByText("0/5 Solved")).toBeInTheDocument();

    // Advance to Puzzle 2 (Anastasia's Mate)
    fireEvent.click(screen.getByRole("button", { name: "Next puzzle" }));
    expect(screen.getByRole("heading", { name: "Anastasia's Mate" })).toBeInTheDocument();
    expect(screen.getByText("02 / 05")).toBeInTheDocument();

    // Solve Anastasia's Mate: 1. Qxh7+! Kxh7 2. Rh3#
    fireEvent.click(container.querySelector('[data-square="h5"]')!);
    fireEvent.click(container.querySelector('[data-square="h7"]')!);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    fireEvent.click(container.querySelector('[data-square="e3"]')!);
    fireEvent.click(container.querySelector('[data-square="h3"]')!);

    expect(screen.getByText(/completes Anastasia's Mate/i)).toBeInTheDocument();
    expect(screen.getByText("1/5 Solved")).toBeInTheDocument();
    expect(window.localStorage.getItem("sts-chess-solved-puzzles")).toContain("anastasia-mate-in-2");

    // Previous puzzle wraps back to Opera Game
    fireEvent.click(screen.getByRole("button", { name: "Previous puzzle" }));
    expect(screen.getByRole("heading", { name: "The Opera Game Finish" })).toBeInTheDocument();
  });

  it("toggles between 2D and lazy-loaded 3D Staunton chessboard with camera presets, collapsible controls, and 2D fallback", async () => {
    render(<ChessBoard />);

    const viewGroup = screen.getByRole("group", { name: "Board view perspective" });
    const btn2d = within(viewGroup).getByRole("button", { name: /^2D$/i });
    const btn3d = within(viewGroup).getByRole("button", { name: /3D/i });
    expect(btn2d).toHaveAttribute("aria-pressed", "true");
    expect(btn3d).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(btn3d);
    expect(btn3d).toHaveAttribute("aria-pressed", "true");

    const stage3d = await screen.findByRole("region", { name: "Interactive 3D Staunton chessboard" });
    expect(stage3d).toHaveAttribute("data-camera-preset", "broadcast");

    // Switch camera presets (Player, Top-Down)
    const presetGroup = within(stage3d).getByRole("group", { name: "3D camera presets" });
    fireEvent.click(within(presetGroup).getByRole("button", { name: "Player" }));
    expect(stage3d).toHaveAttribute("data-camera-preset", "player");

    fireEvent.click(within(presetGroup).getByRole("button", { name: "Top-Down" }));
    expect(stage3d).toHaveAttribute("data-camera-preset", "top");

    // Collapse & expand the floating camera bar
    fireEvent.click(within(stage3d).getByRole("button", { name: "Collapse 3D camera controls" }));
    expect(within(stage3d).queryByRole("group", { name: "3D camera presets" })).not.toBeInTheDocument();
    fireEvent.click(within(stage3d).getByRole("button", { name: "Expand 3D camera controls" }));
    expect(within(stage3d).getByRole("group", { name: "3D camera presets" })).toBeInTheDocument();

    // In jsdom (no hardware WebGL), graceful fallback offers one-click return to 2D board
    const switch2d = within(stage3d).getByRole("button", { name: "Switch to 2D Board" });
    fireEvent.click(switch2d);
    expect(btn2d).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("group", { name: /Interactive 8 by 8 chessboard/i })).toBeInTheDocument();
  });

  it("filters Section 05 Tournament Results across All, 1st Place, Arena, Swiss, and Over-the-Board", () => {
    render(<Chess />);

    const tablist = screen.getByRole("tablist", { name: "Filter tournament results" });
    const list = screen.getByRole("list", { name: "Tournament results list" });

    // Default All shows all 19 entries
    expect(within(list).getAllByRole("listitem")).toHaveLength(19);

    // Filter to Swiss (3 entries)
    fireEvent.click(within(tablist).getByRole("tab", { name: /Swiss/i }));
    const swissItems = within(list).getAllByRole("listitem");
    expect(swissItems).toHaveLength(3);
    expect(list).toHaveTextContent("Chess.com Swiss Blitz Tournament");
    expect(list).toHaveTextContent("Chess.com Swiss Bullet Tournament");
    expect(list).toHaveTextContent("Chess.com Swiss Rapid Tournament");

    // Filter to 1st Place (includes 1st Place & Winner entries)
    fireEvent.click(within(tablist).getByRole("tab", { name: /1st Place/i }));
    const firstPlaceItems = within(list).getAllByRole("listitem");
    expect(firstPlaceItems.length).toBeGreaterThanOrEqual(10);
    expect(list).not.toHaveTextContent("Runner-up");
    expect(list).not.toHaveTextContent("2nd Place");

    // Filter to Over-the-Board
    fireEvent.click(within(tablist).getByRole("tab", { name: /Over-the-Board/i }));
    expect(list).toHaveTextContent("Brilliant Trophy Junior");
    expect(list).not.toHaveTextContent("Chess.com Swiss Blitz Tournament");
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
    expect(screen.getByText("Gaudium Inter-arena")).toBeInTheDocument();
    expect(screen.getByText("Grand Gaudium Sportopia Arena")).toBeInTheDocument();
    expect(screen.getByText("1/0 Chess.com Bullet Arena")).toBeInTheDocument();
    expect(screen.getByText("Chess.com Swiss Blitz Tournament")).toBeInTheDocument();
    expect(screen.getByText("Chess.com Swiss Bullet Tournament")).toBeInTheDocument();
    expect(screen.getByText("102 Member Celebration Arena")).toBeInTheDocument();
    expect(screen.getByText("3 Check Fun Blitz Arena")).toBeInTheDocument();
    expect(screen.getByText("Chess.com Swiss Rapid Tournament")).toBeInTheDocument();
    expect(screen.getByText("Chess.com Bullet Arena")).toBeInTheDocument();
    expect(screen.getByText("UCN Community Blitz Arena")).toBeInTheDocument();
    expect(screen.getAllByText("Chess.com Blitz Arena")).toHaveLength(2);

    expect(screen.getByText("Tournament Participation")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Participated in 134 chess tournaments on Chess.com, 766 tournaments on Lichess, and 17 tournaments on World Chess.",
      ),
    ).toBeInTheDocument();
    const participationList = screen.getByRole("list", {
      name: "Chess tournament participation by platform",
    });
    expect(participationList).toHaveTextContent("Chess.com");
    expect(participationList).toHaveTextContent("134");
    expect(participationList).toHaveTextContent("Lichess");
    expect(participationList).toHaveTextContent("766");
    expect(participationList).toHaveTextContent("World Chess");
    expect(participationList).toHaveTextContent("17");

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
    expect(participationList.closest(".glass-card")).toBe(ratingsList.closest(".glass-card"));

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

import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { ClientOnly } from "@tanstack/react-router";
import { Chess, type Square as ChessJsSquare } from "chess.js";
import {
  ArrowUpDown,
  Box,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Cpu,
  Eye,
  Lightbulb,
  RotateCcw,
  Undo2,
} from "lucide-react";
import {
  applyMove,
  CHESS_PUZZLES,
  computeMaterialState,
  fenToBoard,
  FILES,
  getLegalMoves,
  pieceLabel,
  RANKS,
  SIGNATURE_PUZZLE,
  STANDARD_FEN,
  type BoardMap,
  type Color,
  type Piece,
  type PieceType,
  type Square,
} from "@/lib/chess";
import {
  DIFFICULTY_PRESETS,
  evaluatePositionSnapshot,
  getDifficultyPreset,
  StockfishController,
  type DifficultyId,
  type EngineEvaluation,
} from "@/lib/stockfish";
import { soundEngine } from "@/lib/sound";
import { loadChessBoard3DChunk } from "@/lib/idlePrefetch";

const LazyChessBoard3D = lazy(loadChessBoard3DChunk);

type Mode = "puzzle" | "sandbox";
type BoardView = "2d" | "3d";
type FeedbackTone = "neutral" | "hint" | "error" | "success";
type PromotionChoice = "q" | "r" | "b" | "n";

const SOLVED_PUZZLES_STORAGE_KEY = "sts-chess-solved-puzzles";

const CAPTURED_GLYPHS: Record<PieceType, string> = {
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟",
};

type DragState = {
  from: Square;
  piece: Piece;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
  hoverSq: Square | null;
  wasAlreadySelected: boolean;
  pointerId: number;
  pointerType: string;
};

/** Upward offset (px) applied to touch-dragged chess pieces so a finger never hides the piece or target square. */
const TOUCH_DRAG_LIFT_PX = 56;

/** Maps centipawn/mate evaluation to White's visual share [0.04 .. 0.96] and concise label. */
function formatEvalBar(ev: EngineEvaluation): { whiteShare: number; label: string; whiteFavored: boolean } {
  if (ev.type === "mate") {
    const whiteWins = ev.value > 0;
    return {
      whiteShare: whiteWins ? 0.97 : 0.03,
      label: `M${Math.abs(ev.value)}`,
      whiteFavored: whiteWins,
    };
  }
  const pawns = ev.value / 100;
  // Smooth sigmoid curve clamped cleanly for chess broadcast feel (±8 pawns saturates)
  const share = 0.5 + 0.46 * Math.tanh(pawns / 3.4);
  const absP = Math.abs(pawns);
  const formatted = absP < 0.05 ? "0.0" : `${pawns > 0 ? "+" : "-"}${absP.toFixed(1)}`;
  return {
    whiteShare: Math.max(0.04, Math.min(0.96, share)),
    label: formatted,
    whiteFavored: ev.value >= 0,
  };
}

const PieceSvg = memo(function PieceSvg({ piece }: { piece: Piece }) {
  const isWhite = piece.color === "w";
  const fill = isWhite ? "#FAF6EE" : "#141216";
  const stroke = isWhite ? "#1B1713" : "#E5C17B";
  const detail = isWhite ? "#3B3228" : "#C5A362";

  return (
    <svg
      viewBox="0 0 45 45"
      className="chess-piece-svg pointer-events-none h-[82%] w-[82%] select-none drop-shadow-[0_2px_2.5px_rgba(0,0,0,0.48)]"
      aria-hidden="true"
    >
      {piece.type === "k" && (
        <g fill={fill} stroke={stroke} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 11.63V6M20 8h5" stroke={stroke} fill="none" />
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
          <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" fill="none" stroke={detail} strokeWidth="1.15" />
        </g>
      )}
      {piece.type === "q" && (
        <g fill={fill} stroke={stroke} strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6" cy="12" r="2.3" />
          <circle cx="14" cy="9" r="2.3" />
          <circle cx="22.5" cy="8" r="2.3" />
          <circle cx="31" cy="9" r="2.3" />
          <circle cx="39" cy="12" r="2.3" />
          <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke={detail} strokeWidth="1.15" />
        </g>
      )}
      {piece.type === "r" && (
        <g fill={fill} stroke={stroke} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
          <path d="M34 14l-3 3H14l-3-3" />
          <path d="M31 17v12.5H14V17" />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          <path d="M11 14h23" fill="none" stroke={detail} strokeWidth="1.15" />
        </g>
      )}
      {piece.type === "b" && (
        <g fill={fill} stroke={stroke} strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z" />
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
          <circle cx="22.5" cy="8" r="2.3" />
          <path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" fill="none" stroke={detail} strokeWidth="1.25" />
        </g>
      )}
      {piece.type === "n" && (
        <g fill={fill} stroke={stroke} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
          <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
          <circle cx="9.5" cy="25.5" r="0.85" fill={detail} stroke="none" />
          <circle cx="15" cy="15.5" r="1.1" fill={detail} stroke="none" />
        </g>
      )}
      {piece.type === "p" && (
        <path
          d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.65"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
});

function chessToBoardMap(chess: Chess): BoardMap {
  return fenToBoard(chess.fen());
}

function findCheckedKingSquare(chess: Chess): Square | null {
  if (!chess.inCheck()) return null;
  const side = chess.turn();
  const grid = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const cell = grid[r]?.[f];
      if (cell && cell.type === "k" && cell.color === side) {
        return cell.square;
      }
    }
  }
  return null;
}

function describeSandboxState(
  chess: Chess,
  playerColor: Color,
  difficulty: DifficultyId,
  lastSan?: string,
): { text: string; tone: FeedbackTone; gameOver: boolean } {
  const preset = getDifficultyPreset(difficulty);
  const turn = chess.turn() as Color;
  const playerLabel = playerColor === "w" ? "White" : "Black";

  if (chess.isCheckmate()) {
    const winner: Color = turn === "w" ? "b" : "w";
    const playerWon = winner === playerColor;
    return {
      text: playerWon
        ? `Checkmate. You win as ${playerLabel}!`
        : `Checkmate. Stockfish (${preset.label}) wins.`,
      tone: playerWon ? "success" : "error",
      gameOver: true,
    };
  }
  if (chess.isStalemate()) {
    return { text: "Stalemate (draw). Start a new game to play again.", tone: "hint", gameOver: true };
  }
  if (chess.isThreefoldRepetition()) {
    return { text: "Draw by threefold repetition.", tone: "hint", gameOver: true };
  }
  if (chess.isInsufficientMaterial()) {
    return { text: "Draw by insufficient checkmating material.", tone: "hint", gameOver: true };
  }
  if (chess.isDraw()) {
    return { text: "Draw by 50-move rule.", tone: "hint", gameOver: true };
  }

  const isPlayerTurn = turn === playerColor;
  const checkNote = chess.inCheck() ? " (in check)" : "";

  if (isPlayerTurn) {
    if (lastSan) {
      return {
        text: `Stockfish played ${lastSan}. Your move as ${playerLabel}${checkNote}.`,
        tone: chess.inCheck() ? "hint" : "neutral",
        gameOver: false,
      };
    }
    return {
      text: `Free Play vs Stockfish (${preset.label} · ${preset.elo}). Your move as ${playerLabel}${checkNote}.`,
      tone: chess.inCheck() ? "hint" : "neutral",
      gameOver: false,
    };
  }

  return {
    text: `Stockfish (${preset.label} · ${preset.elo}) is thinking…`,
    tone: "hint",
    gameOver: false,
  };
}

export const ChessBoard = memo(function ChessBoard() {
  const [mode, setMode] = useState<Mode>("puzzle");
  const [boardView, setBoardView] = useState<BoardView>("2d");
  const [activePuzzleIndex, setActivePuzzleIndex] = useState(0);
  const [solvedPuzzleIds, setSolvedPuzzleIds] = useState<string[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [board, setBoard] = useState<BoardMap>(() => fenToBoard(SIGNATURE_PUZZLE.fen));
  const [turn, setTurn] = useState<Color>(SIGNATURE_PUZZLE.turn);
  const [selected, setSelected] = useState<Square | null>(null);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [puzzleStep, setPuzzleStep] = useState(0);
  const [solved, setSolved] = useState(false);
  const [hintSquare, setHintSquare] = useState<Square | null>(null);
  const [moveLog, setMoveLog] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ text: string; tone: FeedbackTone }>({
    text: SIGNATURE_PUZZLE.prompt,
    tone: "neutral",
  });

  // Stockfish Free Play state
  const [playerColor, setPlayerColor] = useState<Color>("w");
  const [difficulty, setDifficulty] = useState<DifficultyId>("club");
  const [engineThinking, setEngineThinking] = useState(false);
  const [sandboxGameOver, setSandboxGameOver] = useState(false);
  const [checkedKingSq, setCheckedKingSq] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [evaluation, setEvaluation] = useState<EngineEvaluation>({ type: "mate", value: 2 });
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [pgnCopied, setPgnCopied] = useState(false);

  const activePuzzle = CHESS_PUZZLES[activePuzzleIndex] ?? SIGNATURE_PUZZLE;

  const chessRef = useRef<Chess>(new Chess());
  const engineRef = useRef<StockfishController | null>(null);
  const timersRef = useRef<number[]>([]);
  const gameEpochRef = useRef(0);
  const dragRef = useRef<DragState | null>(null);
  const pointerConsumedClickRef = useRef<Square | null>(null);
  const pointerClickClearTimerRef = useRef<number | null>(null);
  const pgnCopyTimerRef = useRef<number | null>(null);
  const moveLogScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SOLVED_PUZZLES_STORAGE_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const validIds = parsed.filter(
          (id): id is string =>
            typeof id === "string" && CHESS_PUZZLES.some((puzzle) => puzzle.id === id),
        );
        if (validIds.length > 0) {
          setSolvedPuzzleIds(validIds);
        }
      }
    } catch {
      // Ignore storage access failures in restricted browsing contexts.
    }
  }, []);

  const recordPuzzleSolved = useCallback((puzzleId: string) => {
    setSolvedPuzzleIds((prev) => {
      if (prev.includes(puzzleId)) return prev;
      const next = [...prev, puzzleId];
      try {
        window.localStorage.setItem(SOLVED_PUZZLES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }, []);

  const markPointerConsumedClick = useCallback((sq: Square | null) => {
    pointerConsumedClickRef.current = sq;
    if (pointerClickClearTimerRef.current !== null) {
      window.clearTimeout(pointerClickClearTimerRef.current);
      pointerClickClearTimerRef.current = null;
    }
    if (sq !== null) {
      pointerClickClearTimerRef.current = window.setTimeout(() => {
        pointerConsumedClickRef.current = null;
        pointerClickClearTimerRef.current = null;
      }, 320);
    }
  }, []);

  const getEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new StockfishController();
    }
    return engineRef.current;
  }, []);

  const clearPendingTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearPendingTimers();
      if (pointerClickClearTimerRef.current !== null) {
        window.clearTimeout(pointerClickClearTimerRef.current);
      }
      if (pgnCopyTimerRef.current !== null) {
        window.clearTimeout(pgnCopyTimerRef.current);
      }
      engineRef.current?.terminate();
      engineRef.current = null;
    };
  }, [clearPendingTimers]);

  useEffect(() => {
    if (mode !== "sandbox" || !moveLogScrollRef.current) return;
    moveLogScrollRef.current.scrollLeft = moveLogScrollRef.current.scrollWidth;
  }, [mode, moveLog.length]);

  const legalTargets = useMemo(() => {
    if (!selected) return [];
    if (mode === "puzzle") {
      if (solved) return [];
      return getLegalMoves(board, selected, turn);
    }
    if (sandboxGameOver || engineThinking || turn !== playerColor) return [];
    const moves = chessRef.current.moves({
      square: selected as ChessJsSquare,
      verbose: true,
    });
    return Array.from(new Set(moves.map((m) => m.to)));
  }, [board, engineThinking, mode, playerColor, sandboxGameOver, selected, solved, turn]);

  const triggerEngineTurn = useCallback(
    (targetColor: Color, targetDifficulty: DifficultyId, epoch: number) => {
      const chess = chessRef.current;
      if (chess.isGameOver()) return;
      if ((chess.turn() as Color) === targetColor) return;

      const preset = getDifficultyPreset(targetDifficulty);
      setEngineThinking(true);
      setFeedback({
        text: `Stockfish (${preset.label} · ${preset.elo}) is thinking…`,
        tone: "hint",
      });

      const startedAt = Date.now();
      const fen = chess.fen();

      void getEngine()
        .findBestMove(fen, targetDifficulty, (liveEval) => {
          if (epoch === gameEpochRef.current) {
            setEvaluation(liveEval);
          }
        })
        .then((best) => {
          if (epoch !== gameEpochRef.current) return;
          if (!best) {
            setEngineThinking(false);
            return;
          }

          const prefersReduced =
            typeof window !== "undefined" &&
            window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
          const isTestEnv = import.meta.env.MODE === "test";
          const minPaceMs = prefersReduced || isTestEnv ? 0 : 160;
          const elapsed = Date.now() - startedAt;
          const waitMs = Math.max(0, minPaceMs - elapsed);

          const applyReply = () => {
            if (epoch !== gameEpochRef.current) return;
            const liveChess = chessRef.current;
            let applied = null;
            try {
              applied = liveChess.move({
                from: best.from,
                to: best.to,
                promotion: best.promotion ?? "q",
              });
            } catch {
              const fallback = liveChess.moves({ verbose: true })[0];
              if (fallback) {
                applied = liveChess.move(fallback);
              }
            }

            setEngineThinking(false);
            if (!applied) return;

            setBoard(chessToBoardMap(liveChess));
            setTurn(liveChess.turn() as Color);
            setLastMove({ from: applied.from, to: applied.to });
            setCheckedKingSq(findCheckedKingSquare(liveChess));
            setMoveLog(liveChess.history());
            setCanUndo(liveChess.history().length > 0);
            setEvaluation(best.evaluation ?? evaluatePositionSnapshot(liveChess.fen()));
            soundEngine.playChessSnap(Boolean(applied.captured));

            const status = describeSandboxState(liveChess, targetColor, targetDifficulty, applied.san);
            setSandboxGameOver(status.gameOver);
            setFeedback({ text: status.text, tone: status.tone });
          };

          if (waitMs > 0) {
            const timerId = window.setTimeout(applyReply, waitMs);
            timersRef.current.push(timerId);
          } else {
            applyReply();
          }
        });
    },
    [getEngine],
  );

  const startSandboxGame = useCallback(
    (nextColor: Color, nextDifficulty: DifficultyId) => {
      clearPendingTimers();
      gameEpochRef.current += 1;
      const epoch = gameEpochRef.current;

      engineRef.current?.resetGame();

      const fresh = new Chess();
      chessRef.current = fresh;

      dragRef.current = null;
      setDragState(null);
      setMode("sandbox");
      setPlayerColor(nextColor);
      setDifficulty(nextDifficulty);
      setFlipped(nextColor === "b");
      setBoard(fenToBoard(STANDARD_FEN));
      setTurn("w");
      setSelected(null);
      setLastMove(null);
      setHintSquare(null);
      setPendingPromotion(null);
      setCheckedKingSq(null);
      setMoveLog([]);
      setSolved(false);
      setPuzzleStep(0);
      setSandboxGameOver(false);
      setCanUndo(false);
      setEvaluation({ type: "cp", value: 0 });

      if (nextColor === "w") {
        setEngineThinking(false);
        const status = describeSandboxState(fresh, nextColor, nextDifficulty);
        setFeedback({ text: status.text, tone: status.tone });
      } else {
        // User picked Black — Stockfish opens as White immediately
        triggerEngineTurn(nextColor, nextDifficulty, epoch);
      }
    },
    [clearPendingTimers, triggerEngineTurn],
  );

  const loadPuzzleByIndex = useCallback(
    (index: number) => {
      const normalized = ((index % CHESS_PUZZLES.length) + CHESS_PUZZLES.length) % CHESS_PUZZLES.length;
      const target = CHESS_PUZZLES[normalized] ?? SIGNATURE_PUZZLE;
      clearPendingTimers();
      gameEpochRef.current += 1;
      engineRef.current?.cancelSearch();
      dragRef.current = null;
      setDragState(null);
      setEngineThinking(false);
      setPendingPromotion(null);
      setCheckedKingSq(null);
      setPgnCopied(false);

      setMode("puzzle");
      setActivePuzzleIndex(normalized);
      setFlipped(false);
      setSelected(null);
      setLastMove(null);
      setHintSquare(null);
      setMoveLog([]);
      setBoard(fenToBoard(target.fen));
      setTurn(target.turn);
      setPuzzleStep(0);
      setSolved(false);
      setSandboxGameOver(false);
      setCanUndo(false);
      setEvaluation({ type: "mate", value: 2 });
      setFeedback({ text: target.prompt, tone: "neutral" });
    },
    [clearPendingTimers],
  );

  const resetForMode = useCallback(
    (targetMode: Mode) => {
      clearPendingTimers();
      gameEpochRef.current += 1;
      engineRef.current?.cancelSearch();
      dragRef.current = null;
      setDragState(null);
      setEngineThinking(false);
      setPendingPromotion(null);
      setCheckedKingSq(null);
      setPgnCopied(false);

      if (targetMode === "puzzle") {
        loadPuzzleByIndex(activePuzzleIndex);
      } else {
        startSandboxGame(playerColor, difficulty);
      }
    },
    [activePuzzleIndex, clearPendingTimers, difficulty, loadPuzzleByIndex, playerColor, startSandboxGame],
  );

  const handleCopyPgn = useCallback(() => {
    if (mode !== "sandbox") return;
    const pgn = chessRef.current.pgn().trim();
    if (!pgn) return;

    const markCopied = () => {
      setPgnCopied(true);
      if (pgnCopyTimerRef.current !== null) {
        window.clearTimeout(pgnCopyTimerRef.current);
      }
      pgnCopyTimerRef.current = window.setTimeout(() => {
        setPgnCopied(false);
        pgnCopyTimerRef.current = null;
      }, 2200);
    };

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(pgn).then(markCopied).catch(() => {
        markCopied();
      });
      return;
    }

    const textarea = document.createElement("textarea");
    textarea.value = pgn;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    try {
      textarea.select();
      if (typeof document.execCommand === "function" && document.execCommand("copy")) {
        markCopied();
      }
    } catch {
      // Ignore copy failure in restricted environments.
    } finally {
      document.body.removeChild(textarea);
    }
  }, [mode]);

  const handleDifficultyChange = (nextDifficulty: DifficultyId) => {
    setDifficulty(nextDifficulty);
    if (mode !== "sandbox") return;
    const chess = chessRef.current;
    if (chess.history().length === 0) {
      // If game hasn't progressed yet, restart cleanly with new difficulty (triggers Stockfish if Black)
      startSandboxGame(playerColor, nextDifficulty);
      return;
    }
    if (!engineThinking && !sandboxGameOver) {
      const preset = getDifficultyPreset(nextDifficulty);
      setFeedback({
        text: `Stockfish set to ${preset.label} (${preset.elo}). Your move as ${playerColor === "w" ? "White" : "Black"}.`,
        tone: "neutral",
      });
    }
  };

  const handleUndoSandboxMove = () => {
    if (mode !== "sandbox") return;
    clearPendingTimers();
    gameEpochRef.current += 1;
    engineRef.current?.cancelSearch();
    setEngineThinking(false);
    setPendingPromotion(null);
    setSelected(null);

    const chess = chessRef.current;
    if (chess.history().length === 0) return;

    // Undo back to the player's turn (usually 2 plies: Stockfish reply + player move, or 1 ply if Stockfish was thinking)
    chess.undo();
    if (chess.history().length > 0 && (chess.turn() as Color) !== playerColor) {
      chess.undo();
    }

    const history = chess.history({ verbose: true });
    const prevLast = history[history.length - 1];

    setBoard(chessToBoardMap(chess));
    setTurn(chess.turn() as Color);
    setLastMove(prevLast ? { from: prevLast.from, to: prevLast.to } : null);
    setCheckedKingSq(findCheckedKingSquare(chess));
    setMoveLog(chess.history());
    setSandboxGameOver(false);
    setCanUndo(chess.history().length > 0);
    setEvaluation(evaluatePositionSnapshot(chess.fen()));

    if ((chess.turn() as Color) !== playerColor) {
      // Edge case: user plays Black and undid back to move 0 — let Stockfish open again
      triggerEngineTurn(playerColor, difficulty, gameEpochRef.current);
    } else {
      const status = describeSandboxState(chess, playerColor, difficulty);
      setFeedback({ text: status.text, tone: status.tone });
    }
  };

  const commitSandboxMove = useCallback(
    (from: Square, to: Square, promotion?: PromotionChoice) => {
      const chess = chessRef.current;
      let moveResult = null;
      try {
        moveResult = chess.move(
          promotion
            ? { from: from as ChessJsSquare, to: to as ChessJsSquare, promotion }
            : { from: from as ChessJsSquare, to: to as ChessJsSquare },
        );
      } catch {
        return;
      }
      if (!moveResult) return;

      setBoard(chessToBoardMap(chess));
      setSelected(null);
      setPendingPromotion(null);
      setLastMove({ from: moveResult.from, to: moveResult.to });
      setTurn(chess.turn() as Color);
      setCheckedKingSq(findCheckedKingSquare(chess));
      setMoveLog(chess.history());
      setCanUndo(true);
      setEvaluation(evaluatePositionSnapshot(chess.fen()));
      soundEngine.playChessSnap(Boolean(moveResult.captured));

      const status = describeSandboxState(chess, playerColor, difficulty);
      setSandboxGameOver(status.gameOver);
      setFeedback({ text: status.text, tone: status.tone });

      if (!status.gameOver && (chess.turn() as Color) !== playerColor) {
        triggerEngineTurn(playerColor, difficulty, gameEpochRef.current);
      }
    },
    [difficulty, playerColor, triggerEngineTurn],
  );

  const handleHint = () => {
    if (mode !== "puzzle" || solved) return;
    const step = activePuzzle.steps[puzzleStep];
    if (!step) return;
    setSelected(step.playerFrom);
    setHintSquare(step.playerFrom);
    setFeedback({ text: step.hintText, tone: "hint" });
  };

  const handleSolution = () => {
    if (mode !== "puzzle") return;
    clearPendingTimers();
    setSelected(null);
    setHintSquare(null);

    const step0 = activePuzzle.steps[0];
    const step1 = activePuzzle.steps[1];
    if (!step0 || !step1) return;

    const startBoard = fenToBoard(activePuzzle.fen);
    const afterWhite1 = applyMove(startBoard, step0.playerFrom, step0.playerTo);
    const afterBlack1 =
      step0.replyFrom && step0.replyTo
        ? applyMove(afterWhite1, step0.replyFrom, step0.replyTo)
        : afterWhite1;
    const afterWhite2 = applyMove(afterBlack1, step1.playerFrom, step1.playerTo);

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setBoard(afterWhite2);
      setLastMove({ from: step1.playerFrom, to: step1.playerTo });
      setPuzzleStep(activePuzzle.steps.length);
      setSolved(true);
      setTurn("b");
      setMoveLog([step0.playerSan, step0.replySan ?? "", step1.playerSan].filter(Boolean));
      setFeedback({ text: activePuzzle.solutionSummary, tone: "success" });
      return;
    }

    setBoard(afterWhite1);
    setLastMove({ from: step0.playerFrom, to: step0.playerTo });
    setMoveLog([step0.playerSan]);
    setFeedback({ text: activePuzzle.solutionIntro, tone: "hint" });

    const t1 = window.setTimeout(() => {
      setBoard(afterBlack1);
      if (step0.replyFrom && step0.replyTo) {
        setLastMove({ from: step0.replyFrom, to: step0.replyTo });
      }
      setMoveLog([step0.playerSan, step0.replySan ?? ""].filter(Boolean));
      setFeedback({ text: activePuzzle.solutionReplyNote, tone: "hint" });
    }, 550);

    const t2 = window.setTimeout(() => {
      setBoard(afterWhite2);
      setLastMove({ from: step1.playerFrom, to: step1.playerTo });
      setPuzzleStep(activePuzzle.steps.length);
      setSolved(true);
      setTurn("b");
      setEvaluation({ type: "mate", value: 0 });
      setMoveLog([step0.playerSan, step0.replySan ?? "", step1.playerSan].filter(Boolean));
      setFeedback({ text: activePuzzle.solutionSummary, tone: "success" });
    }, 1150);

    timersRef.current.push(t1, t2);
  };

  useEffect(() => {
    const onFreePlayEvent = () => resetForMode("sandbox");
    const onPuzzleEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ index?: number }>).detail;
      loadPuzzleByIndex(typeof detail?.index === "number" ? detail.index : 0);
    };
    window.addEventListener("sts:chess-freeplay", onFreePlayEvent);
    window.addEventListener("sts:chess-puzzle", onPuzzleEvent);
    return () => {
      window.removeEventListener("sts:chess-freeplay", onFreePlayEvent);
      window.removeEventListener("sts:chess-puzzle", onPuzzleEvent);
    };
  }, [loadPuzzleByIndex, resetForMode]);

  const getLegalTargetsFor = useCallback(
    (sq: Square): Square[] => {
      if (mode === "puzzle") {
        if (solved) return [];
        return getLegalMoves(board, sq, turn);
      }
      if (sandboxGameOver || engineThinking || turn !== playerColor) return [];
      const moves = chessRef.current.moves({
        square: sq as ChessJsSquare,
        verbose: true,
      });
      return Array.from(new Set(moves.map((m) => m.to))) as Square[];
    },
    [board, engineThinking, mode, playerColor, sandboxGameOver, solved, turn],
  );

  const attemptMove = useCallback(
    (fromSq: Square, toSq: Square) => {
      if (mode === "puzzle") {
        const expected = activePuzzle.steps[puzzleStep];
        if (!expected) return;

        if (fromSq === expected.playerFrom && toSq === expected.playerTo) {
          clearPendingTimers();
          const isCapture = Boolean(board[toSq]);
          const afterPlayer = applyMove(board, fromSq, toSq);
          setBoard(afterPlayer);
          setSelected(null);
          setHintSquare(null);
          setLastMove({ from: fromSq, to: toSq });
          setMoveLog((prev) => [...prev, expected.playerSan]);
          soundEngine.playChessSnap(isCapture);

          if (expected.replyFrom && expected.replyTo) {
            setTurn("b");
            setEvaluation({ type: "mate", value: 1 });
            setFeedback({ text: `${expected.playerSan} Black must capture...`, tone: "success" });
            const replyFrom = expected.replyFrom;
            const replyTo = expected.replyTo;
            const replySan = expected.replySan;
            const delay =
              typeof window !== "undefined" &&
              window.matchMedia("(prefers-reduced-motion: reduce)").matches
                ? 0
                : 420;
            const timerId = window.setTimeout(() => {
              const replyCapture = Boolean(afterPlayer[replyTo]);
              const afterReply = applyMove(afterPlayer, replyFrom, replyTo);
              setBoard(afterReply);
              setLastMove({ from: replyFrom, to: replyTo });
              setTurn("w");
              setPuzzleStep((prev) => prev + 1);
              if (replySan) setMoveLog((prev) => [...prev, replySan]);
              setFeedback({ text: expected.successText, tone: "success" });
              soundEngine.playChessSnap(replyCapture);
            }, delay);
            timersRef.current.push(timerId);
          } else {
            setPuzzleStep((prev) => prev + 1);
            setSolved(true);
            setTurn("b");
            setEvaluation({ type: "mate", value: 0 });
            setFeedback({ text: expected.successText, tone: "success" });
            recordPuzzleSolved(activePuzzle.id);
            soundEngine.playDrawerChime();
          }
        } else {
          setSelected(null);
          setFeedback({
            text:
              puzzleStep === 0
                ? activePuzzle.wrongStepHints[0]
                : activePuzzle.wrongStepHints[1],
            tone: "error",
          });
        }
        return;
      }

      // Free Play vs Stockfish — check if move is a pawn promotion
      const movingPiece = board[fromSq];
      const targetRank = toSq[1];
      if (movingPiece?.type === "p" && (targetRank === "8" || targetRank === "1")) {
        setPendingPromotion({ from: fromSq, to: toSq });
        return;
      }

      commitSandboxMove(fromSq, toSq);
    },
    [activePuzzle, board, clearPendingTimers, commitSandboxMove, mode, puzzleStep, recordPuzzleSolved],
  );

  const handleSquareClick = (sq: Square) => {
    if (pointerConsumedClickRef.current !== null) {
      const consumed = pointerConsumedClickRef.current;
      markPointerConsumedClick(null);
      if (consumed === sq) return;
    }
    if (mode === "puzzle" && solved) return;
    if (mode === "puzzle" && turn !== "w") return;
    if (mode === "sandbox" && (sandboxGameOver || engineThinking || turn !== playerColor)) return;
    if (pendingPromotion) setPendingPromotion(null);

    const clickedPiece = board[sq];

    if (selected && legalTargets.includes(sq)) {
      attemptMove(selected, sq);
      return;
    }

    const selectableColor = mode === "sandbox" ? playerColor : turn;
    if (clickedPiece && clickedPiece.color === selectableColor) {
      soundEngine.playChessSnap(false);
      setSelected((current) => (current === sq ? null : sq));
      return;
    }

    setSelected(null);
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;
      const dist = Math.hypot(e.clientX - current.startX, e.clientY - current.startY);
      const active = current.active || dist > 5;
      const liftY = current.pointerType === "touch" ? TOUCH_DRAG_LIFT_PX : 0;
      let hoverSq: Square | null = current.hoverSq;
      if (active) {
        const hit = document.elementFromPoint(e.clientX, e.clientY - liftY)?.closest<HTMLElement>("[data-square]");
        hoverSq = (hit?.dataset["square"] as Square | undefined) ?? null;
      }
      const next: DragState = {
        ...current,
        x: e.clientX,
        y: e.clientY,
        active,
        hoverSq,
      };
      dragRef.current = next;
      if (active) {
        setDragState(next);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;
      dragRef.current = null;
      setDragState(null);

      // Pure click/tap without dragging: toggle off only if piece was already selected before press;
      // otherwise preserve the selection created on pointerdown so the follow-up click doesn't undo it.
      if (!current.active) {
        markPointerConsumedClick(current.from);
        if (current.wasAlreadySelected) {
          setSelected(null);
        }
        return;
      }

      const liftY = current.pointerType === "touch" ? TOUCH_DRAG_LIFT_PX : 0;
      const hit = document.elementFromPoint(e.clientX, e.clientY - liftY)?.closest<HTMLElement>("[data-square]");
      const dropSq = ((hit?.dataset["square"] as Square | undefined) ?? current.hoverSq) ?? null;
      markPointerConsumedClick(dropSq ?? current.from);

      if (!dropSq || dropSq === current.from) {
        // Dropped back onto origin square — keep selected so user can click a destination next
        setSelected(current.from);
        return;
      }
      const targets = getLegalTargetsFor(current.from);
      if (targets.includes(dropSq)) {
        attemptMove(current.from, dropSq);
      } else {
        setSelected(null);
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;
      dragRef.current = null;
      setDragState(null);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
    };
  }, [attemptMove, getLegalTargetsFor, markPointerConsumedClick]);

  const handleSquarePointerDown = (sq: Square, event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    if (mode === "puzzle" && (solved || turn !== "w")) return;
    if (mode === "sandbox" && (sandboxGameOver || engineThinking || turn !== playerColor)) return;
    if (pendingPromotion) {
      setPendingPromotion(null);
      markPointerConsumedClick(sq);
      return;
    }

    // If a piece is already selected and the user presses a legal destination square (empty or capture),
    // commit the move immediately on press for crisp Chess.com / Lichess responsiveness.
    if (selected && legalTargets.includes(sq)) {
      markPointerConsumedClick(sq);
      attemptMove(selected, sq);
      return;
    }

    const piece = board[sq];
    const selectableColor = mode === "sandbox" ? playerColor : turn;
    if (!piece || piece.color !== selectableColor) {
      if (selected) {
        markPointerConsumedClick(sq);
        setSelected(null);
      }
      return;
    }

    const wasAlreadySelected = selected === sq;
    if (!wasAlreadySelected) {
      soundEngine.playChessSnap(false);
    }
    setSelected(sq);

    const initial: DragState = {
      from: sq,
      piece,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      active: false,
      hoverSq: sq,
      wasAlreadySelected,
      pointerId: event.pointerId,
      pointerType: event.pointerType || "mouse",
    };
    dragRef.current = initial;
  };

  const evalDisplay = useMemo(() => formatEvalBar(evaluation), [evaluation]);
  const materialState = useMemo(
    () => (mode === "sandbox" ? computeMaterialState(board) : null),
    [board, mode],
  );
  const sandboxMovePairs = useMemo(() => {
    if (mode !== "sandbox") return [];
    const pairs: { moveNumber: number; white: string; black: string | undefined }[] = [];
    for (let i = 0; i < moveLog.length; i += 2) {
      pairs.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: moveLog[i] ?? "",
        black: moveLog[i + 1],
      });
    }
    return pairs;
  }, [mode, moveLog]);

  const displayRanks = flipped ? [...RANKS].reverse() : [...RANKS];
  const displayFiles = flipped ? [...FILES].reverse() : [...FILES];
  const activePreset = getDifficultyPreset(difficulty);
  const activePuzzleSolved = solvedPuzzleIds.includes(activePuzzle.id);

  const feedbackColor =
    feedback.tone === "success"
      ? "text-primary"
      : feedback.tone === "error"
        ? "text-[#e5a07b]"
        : feedback.tone === "hint"
          ? "text-foreground"
          : "text-muted-foreground";

  return (
    <div className="chess-board-shell luxury-frame w-full rounded-2xl p-5 sm:p-6">
      {/* Header + Spring-Animated Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-primary">
            {mode === "puzzle"
              ? activePuzzle.source
              : `Stockfish Engine · ${activePreset.label} · ${activePreset.elo}`}
          </p>
          <h3 className="mt-0.5 font-serif text-xl font-semibold text-foreground [text-wrap:balance] sm:text-2xl">
            {mode === "puzzle" ? activePuzzle.title : "Free Play vs Stockfish"}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Board view perspective"
            className="inline-flex items-center rounded-full border border-white/[0.09] bg-[#070709]/85 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
          >
            <button
              type="button"
              aria-pressed={boardView === "2d"}
              onClick={() => setBoardView("2d")}
              className={`min-h-11 rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-9 ${
                boardView === "2d"
                  ? "bg-primary/18 text-primary ring-1 ring-primary/45"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              2D
            </button>
            <button
              type="button"
              aria-pressed={boardView === "3d"}
              onClick={() => setBoardView("3d")}
              className={`inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-9 ${
                boardView === "3d"
                  ? "bg-primary/18 text-primary ring-1 ring-primary/45"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Box className="size-3" aria-hidden="true" />
              <span>3D</span>
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Chessboard mode"
            className="relative grid grid-cols-2 items-center rounded-full border border-white/[0.09] bg-[#070709]/85 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-gradient-to-b from-[#E5C17B]/28 to-[#D4AF37]/14 ring-1 ring-[#E5C17B]/58 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_16px_-6px_rgba(212,175,55,0.42)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.45,0.64,1)] will-change-transform"
              style={{ transform: `translate3d(${mode === "puzzle" ? 0 : 100}%, 0, 0)` }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={mode === "puzzle"}
              data-cursor="PLAY"
              onClick={() => resetForMode("puzzle")}
              className={`relative z-10 min-h-11 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-9 ${
                mode === "puzzle" ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Tactical Puzzle
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "sandbox"}
              data-cursor="PLAY"
              onClick={() => resetForMode("sandbox")}
              className={`relative z-10 min-h-11 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-9 ${
                mode === "sandbox" ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Free Play
            </button>
          </div>
        </div>
      </div>

      {/* Puzzle Gallery Switcher & Solved Streak (Tactical Puzzle Mode) */}
      {mode === "puzzle" && (
        <div
          aria-label="Tactical puzzle gallery"
          className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.07] pb-3.5"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] uppercase tracking-[0.18em]">
            <span className="tabular-nums text-primary">
              {String(activePuzzleIndex + 1).padStart(2, "0")} / {String(CHESS_PUZZLES.length).padStart(2, "0")}
            </span>
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="text-foreground/90">{activePuzzle.difficulty}</span>
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="text-muted-foreground">{activePuzzle.motif}</span>
            {activePuzzleSolved && (
              <>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-primary">
                  <Check className="size-3" aria-hidden="true" />
                  Solved
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span
              aria-label={`Puzzles solved: ${solvedPuzzleIds.length} of ${CHESS_PUZZLES.length}`}
              className="font-mono text-[10px] uppercase tabular-nums tracking-[0.16em] text-faint"
            >
              {solvedPuzzleIds.length}/{CHESS_PUZZLES.length} Solved
            </span>
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous puzzle"
                onClick={() => loadPuzzleByIndex(activePuzzleIndex - 1)}
                className="inline-flex size-11 items-center justify-center rounded-lg border border-white/[0.1] bg-[#0B0B10] text-muted-foreground transition-colors hover:border-primary/45 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:size-9"
              >
                <ChevronLeft className="size-4 sm:size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next puzzle"
                onClick={() => loadPuzzleByIndex(activePuzzleIndex + 1)}
                className="inline-flex size-11 items-center justify-center rounded-lg border border-white/[0.1] bg-[#0B0B10] text-muted-foreground transition-colors hover:border-primary/45 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:size-9"
              >
                <ChevronRight className="size-4 sm:size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Free Play Stockfish Match Setup: Color Picker + Difficulty Selector */}
      {mode === "sandbox" && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#070709]/70 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:flex-row sm:items-center sm:justify-between">
          {/* Play As Color Selector */}
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Play as
            </span>
            <div
              role="group"
              aria-label="Choose your piece color"
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0D0D12] p-0.5"
            >
              <button
                type="button"
                aria-pressed={playerColor === "w"}
                onClick={() => startSandboxGame("w", difficulty)}
                className={`inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-8 sm:px-2.5 ${
                  playerColor === "w"
                    ? "bg-primary/18 text-primary ring-1 ring-primary/45"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full border border-black/30 bg-[#FAF6EE]"
                />
                <span>White</span>
              </button>
              <button
                type="button"
                aria-pressed={playerColor === "b"}
                onClick={() => startSandboxGame("b", difficulty)}
                className={`inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-8 sm:px-2.5 ${
                  playerColor === "b"
                    ? "bg-primary/18 text-primary ring-1 ring-primary/45"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full border border-primary/70 bg-[#141216]"
                />
                <span>Black</span>
              </button>
            </div>
          </div>

          {/* Difficulty Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Level
            </span>
            <div
              role="group"
              aria-label="Stockfish difficulty level"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0D0D12] p-0.5"
            >
              {DIFFICULTY_PRESETS.map((preset) => {
                const active = difficulty === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    title={`${preset.label} (${preset.elo} ELO)`}
                    onClick={() => handleDifficultyChange(preset.id)}
                    className={`min-h-11 whitespace-nowrap rounded-md px-3 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-8 sm:px-2.5 ${
                      active
                        ? "bg-primary/18 text-primary ring-1 ring-primary/45"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Free Play Material Balance & Live SAN Move History */}
      {mode === "sandbox" && materialState && (
        <div className="mt-3 grid gap-2.5 rounded-xl border border-white/[0.08] bg-[#070709]/65 px-3.5 py-2.5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-4">
          {/* Captured Pieces & Net Material Counter */}
          <div
            aria-label="Captured pieces and material advantage"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-[0.16em]"
          >
            <span className="text-muted-foreground">Material</span>
            <span className="tabular-nums text-primary">
              {materialState.whiteAdvantage === 0
                ? "Even"
                : materialState.whiteAdvantage > 0
                  ? `White +${materialState.whiteAdvantage}`
                  : `Black +${Math.abs(materialState.whiteAdvantage)}`}
            </span>
            {materialState.capturedByWhite.length > 0 && (
              <span
                aria-label="Pieces captured by White"
                className="text-xs tracking-tight text-foreground/80"
                title="Captured by White"
              >
                {materialState.capturedByWhite.map((t) => CAPTURED_GLYPHS[t]).join("")}
              </span>
            )}
            {materialState.capturedByBlack.length > 0 && (
              <span
                aria-label="Pieces captured by Black"
                className="text-xs tracking-tight text-primary/75"
                title="Captured by Black"
              >
                {materialState.capturedByBlack.map((t) => CAPTURED_GLYPHS[t]).join("")}
              </span>
            )}
          </div>

          {/* Scrollable Paired SAN Move History */}
          <div
            ref={moveLogScrollRef}
            aria-label="Move history"
            className="flex min-w-0 items-center gap-2 overflow-x-auto whitespace-nowrap font-mono text-[11px] tabular-nums text-muted-foreground sm:justify-end"
          >
            {sandboxMovePairs.length === 0 ? (
              <span className="text-[10px] uppercase tracking-[0.16em] text-faint">
                SAN Log · Awaiting first move
              </span>
            ) : (
              sandboxMovePairs.map((pair) => (
                <span key={pair.moveNumber} className="inline-flex shrink-0 items-center gap-1">
                  <span className="text-faint">{pair.moveNumber}.</span>
                  <span className="text-foreground/90">{pair.white}</span>
                  {pair.black && <span className="text-primary/90">{pair.black}</span>}
                </span>
              ))
            )}
          </div>
        </div>
      )}

      {/* Horological Live Status Readout */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="mt-4 flex min-h-11 items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#070709]/80 px-3.5 py-2.5 text-xs leading-relaxed shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
      >
        <div className={`flex items-start gap-2 ${feedbackColor}`}>
          {feedback.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
          ) : engineThinking ? (
            <Cpu className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
          ) : (
            <span
              aria-hidden="true"
              className={`mt-1.5 size-1.5 shrink-0 rounded-full ${
                feedback.tone === "error"
                  ? "bg-[#e5a07b]"
                  : feedback.tone === "hint"
                    ? "bg-[#f3dfb3]"
                    : "bg-primary/70"
              }`}
            />
          )}
          <span>{feedback.text}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2 font-mono text-[10px] tabular-nums text-faint">
          {moveLog.length > 0 ? (
            <span className="rounded border border-primary/20 bg-primary/[0.06] px-2 py-0.5 text-primary/90">
              {moveLog.slice(-4).join(" ")}
            </span>
          ) : (
            <span className="uppercase tracking-[0.18em] text-faint">
              {turn === "w" ? "White" : "Black"}
            </span>
          )}
        </div>
      </div>

      {/* 8x8 Bespoke Smoked-Glass Collector's Board + Live Stockfish Evaluation Bar */}
      <div className="relative mt-5 flex items-stretch justify-center gap-2.5 sm:gap-3.5">
        {/* Vertical Horological Evaluation Bar */}
        <div
          role="meter"
          aria-label="Position evaluation"
          aria-valuemin={-10}
          aria-valuemax={10}
          aria-valuenow={
            evaluation.type === "mate"
              ? evaluation.value > 0
                ? 10
                : -10
              : Math.max(-10, Math.min(10, Number((evaluation.value / 100).toFixed(1))))
          }
          aria-valuetext={`${evalDisplay.whiteFavored ? "White" : "Black"} ${evalDisplay.label}`}
          title={`Engine Eval: ${evalDisplay.label}`}
          className="relative flex w-6 shrink-0 flex-col items-center justify-between overflow-hidden rounded-lg border border-white/[0.1] bg-[#0B0B10] py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:w-7"
        >
          {/* Black Fill / White Fill with smooth scaleY transition */}
          <div className="relative h-full w-full overflow-hidden rounded-[5px] bg-[#141218]">
            <div
              className={`absolute inset-x-0 w-full bg-gradient-to-t from-[#E5C17B] via-[#EFE0BC] to-[#FAF6EE] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                flipped ? "top-0 origin-top" : "bottom-0 origin-bottom"
              }`}
              style={{
                height: "100%",
                transform: `scaleY(${evalDisplay.whiteShare.toFixed(3)})`,
              }}
            />
            {/* Midline 0.0 hairline */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-px bg-primary/45"
            />
          </div>
          <span
            className={`pointer-events-none absolute z-20 rounded bg-[#07070B]/90 px-1 py-0.5 font-mono text-[8px] font-semibold tabular-nums tracking-tight ${
              evalDisplay.whiteFavored ? "bottom-1.5 text-[#F5E5C2]" : "top-1.5 text-muted-foreground"
            }`}
          >
            {evalDisplay.label}
          </span>
        </div>

        {boardView === "3d" ? (
          <div data-cursor="PLAY" className="relative flex-1 max-w-[min(100%,512px)]">
            <ClientOnly
              fallback={
                <div className="flex aspect-square w-full items-center justify-center rounded-xl border border-white/[0.1] bg-[#07070B] font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                  Loading 3D Staunton Stage…
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="flex aspect-square w-full items-center justify-center rounded-xl border border-white/[0.1] bg-[#07070B] font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                    Loading 3D Staunton Stage…
                  </div>
                }
              >
                <LazyChessBoard3D
                  board={board}
                  selected={selected}
                  legalTargets={legalTargets}
                  lastMove={lastMove}
                  hintSquare={hintSquare}
                  checkedKingSq={mode === "sandbox" ? checkedKingSq : null}
                  flipped={flipped}
                  onSquareSelect={handleSquareClick}
                  onFallbackTo2D={() => setBoardView("2d")}
                />
              </Suspense>
            </ClientOnly>

            {/* Shared Pawn Promotion Picker Overlay (3D Free Play) */}
            {pendingPromotion && (
              <div
                role="dialog"
                aria-label="Choose pawn promotion piece"
                className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-[#070709]/85 p-4"
              >
                <div className="rounded-xl border border-primary/35 bg-[#111116] p-4 text-center shadow-2xl">
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                    Promote Pawn
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    {(["q", "r", "b", "n"] as PromotionChoice[]).map((pType) => (
                      <button
                        key={pType}
                        type="button"
                        aria-label={`Promote to ${pieceLabel({ color: playerColor, type: pType as PieceType })}`}
                        onClick={() =>
                          commitSandboxMove(pendingPromotion.from, pendingPromotion.to, pType)
                        }
                        className="flex size-12 items-center justify-center rounded-lg border border-white/[0.12] bg-[#1A1A22] transition-colors hover:border-primary/60 hover:bg-primary/15"
                      >
                        <PieceSvg piece={{ color: playerColor, type: pType as PieceType }} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
        <div data-cursor="PLAY" className="chess-board-frame chess-tourbillon-case flex-1 max-w-[min(100%,512px)]">
          {/* Corner Horological Screws */}
          <span className="tourbillon-screw tourbillon-screw-tl" aria-hidden="true" />
          <span className="tourbillon-screw tourbillon-screw-tr" aria-hidden="true" />
          <span className="tourbillon-screw tourbillon-screw-bl" aria-hidden="true" />
          <span className="tourbillon-screw tourbillon-screw-br" aria-hidden="true" />

          {/* Top Brushed-Gold File Rail (a-h) */}
          <div className="mb-1.5 grid grid-cols-[16px_1fr_16px] items-center gap-1.5 opacity-55" aria-hidden="true">
            <span />
            <div className="grid grid-cols-8 place-items-center">
              {displayFiles.map((file) => (
                <span key={`f-t-${file}`} className="chess-coord-engraved uppercase">
                  {file}
                </span>
              ))}
            </div>
            <span />
          </div>

          <div className="grid grid-cols-[16px_1fr_16px] items-center gap-1.5">
            {/* Left Brushed-Gold Rank Rail (1-8) */}
            <div className="grid h-full grid-rows-8 place-items-center" aria-hidden="true">
              {displayRanks.map((rank) => (
                <span key={`r-l-${rank}`} className="chess-coord-engraved">
                  {rank}
                </span>
              ))}
            </div>

            {/* Inner 8x8 Recessed Obsidian & Champagne-Ivory Playing Field */}
            <div className="chess-field-well relative">
              <div
                role="group"
                aria-label="Interactive 8 by 8 chessboard"
                className="grid aspect-square w-full touch-none grid-cols-8 grid-rows-8 overflow-hidden rounded-[5px] select-none"
              >
                {displayRanks.map((rank) =>
                  displayFiles.map((file) => {
                    const sq = `${file}${rank}` as Square;
                    const fileNum = file.charCodeAt(0) - 97;
                    const rankNum = Number(rank) - 1;
                    const isLight = (fileNum + rankNum) % 2 === 1;
                    const piece = board[sq];
                    const isSelected = selected === sq;
                    const isTarget = legalTargets.includes(sq);
                    const isLast = lastMove?.from === sq || lastMove?.to === sq;
                    const isHint = hintSquare === sq && !isSelected;
                    const isCheckedKing = mode === "sandbox" && checkedKingSq === sq;
                    const isDragSource = dragState?.active && dragState.from === sq;
                    const isDragHover =
                      dragState?.active &&
                      dragState.hoverSq === sq &&
                      getLegalTargetsFor(dragState.from).includes(sq);
                    const selectableColor = mode === "sandbox" ? playerColor : turn;
                    const canPickPiece =
                      Boolean(piece && piece.color === selectableColor) &&
                      !(mode === "puzzle" && (solved || turn !== "w")) &&
                      !(mode === "sandbox" && (sandboxGameOver || engineThinking || turn !== playerColor));

                    return (
                      <button
                        key={sq}
                        type="button"
                        draggable={false}
                        data-square={sq}
                        aria-label={
                          piece
                            ? `${sq}, ${pieceLabel(piece)}${isTarget ? ", capture target" : ""}`
                            : `${sq}, empty${isTarget ? ", legal move" : ""}`
                        }
                        onPointerDown={(e) => handleSquarePointerDown(sq, e)}
                        onClick={() => handleSquareClick(sq)}
                        className={`chess-square relative flex aspect-square touch-none select-none items-center justify-center p-0 transition-[transform,filter,background-color,box-shadow] duration-150 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring ${
                          canPickPiece ? "cursor-grab active:cursor-grabbing" : isTarget ? "cursor-pointer" : "cursor-default"
                        } ${
                          isLight ? "chess-sq-light" : "chess-sq-dark"
                        } ${isLast ? "chess-sq-last" : ""} ${isSelected ? "chess-sq-selected" : ""} ${
                          isHint ? "chess-sq-hint" : ""
                        } ${isDragHover ? "ring-2 ring-inset ring-primary bg-primary/20" : ""} ${
                          isCheckedKing ? "ring-2 ring-inset ring-[#e58b7b] shadow-[inset_0_0_14px_rgba(229,120,100,0.45)]" : ""
                        }`}
                      >
                        {piece && (
                          <span
                            key={lastMove?.to === sq ? `landed-${sq}-${moveLog.length}` : sq}
                            className={`flex h-full w-full items-center justify-center transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                              isDragSource ? "opacity-25 scale-90" : isSelected ? "-translate-y-0.5 scale-[1.09]" : ""
                            } ${lastMove?.to === sq ? "chess-piece-landed" : ""}`}
                          >
                            <PieceSvg piece={piece} />
                          </span>
                        )}

                        {isTarget && !piece && (
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none size-[30%] rounded-full shadow-[0_0_12px_rgba(229,193,123,0.55)] ${
                              isLight ? "bg-[#211D19]/60" : "bg-[#E5C17B]/85"
                            }`}
                          />
                        )}
                        {isTarget && piece && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-[6%] rounded-full border-[3px] border-[#E5C17B] shadow-[0_0_12px_rgba(229,193,123,0.6)]"
                          />
                        )}
                      </button>
                    );
                  }),
                )}
              </div>

              {/* Pawn Promotion Picker Overlay (Free Play) */}
              {pendingPromotion && (
                <div
                  role="dialog"
                  aria-label="Choose pawn promotion piece"
                  className="absolute inset-0 z-20 flex items-center justify-center rounded-[5px] bg-[#070709]/85 p-4"
                >
                  <div className="rounded-xl border border-primary/35 bg-[#111116] p-4 text-center shadow-2xl">
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                      Promote Pawn
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      {(["q", "r", "b", "n"] as PromotionChoice[]).map((pType) => (
                        <button
                          key={pType}
                          type="button"
                          aria-label={`Promote to ${pieceLabel({ color: playerColor, type: pType as PieceType })}`}
                          onClick={() =>
                            commitSandboxMove(pendingPromotion.from, pendingPromotion.to, pType)
                          }
                          className="flex size-12 items-center justify-center rounded-lg border border-white/[0.12] bg-[#1A1A22] transition-colors hover:border-primary/60 hover:bg-primary/15"
                        >
                          <PieceSvg piece={{ color: playerColor, type: pType as PieceType }} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Mirror Rank Index */}
            <div className="grid h-full grid-rows-8 place-items-center opacity-45" aria-hidden="true">
              {displayRanks.map((rank) => (
                <span key={`r-r-${rank}`} className="chess-coord-engraved">
                  {rank}
                </span>
              ))}
            </div>
          </div>

          {/* Bottom Brushed-Gold File Rail (a-h) */}
          <div className="mt-1.5 grid grid-cols-[16px_1fr_16px] items-center gap-1.5" aria-hidden="true">
            <span />
            <div className="grid grid-cols-8 place-items-center">
              {displayFiles.map((file) => (
                <span key={`f-${file}`} className="chess-coord-engraved uppercase">
                  {file}
                </span>
              ))}
            </div>
            <span />
          </div>
        </div>
        )}</div>

      {/* Compact Utility Controls */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => resetForMode(mode)}
            className="btn-champagne inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.1] bg-surface/80 px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-9"
          >
            <RotateCcw className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span>{mode === "sandbox" && sandboxGameOver ? "Play Again" : "Reset Board"}</span>
          </button>

          <button
            type="button"
            onClick={() => setFlipped((prev) => !prev)}
            className="btn-champagne inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.1] bg-surface/80 px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-9"
          >
            <ArrowUpDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Flip Board</span>
          </button>
        </div>

        {mode === "puzzle" ? (
          <div className="flex flex-wrap items-center gap-2">
            {solved ? (
              <button
                type="button"
                onClick={() => loadPuzzleByIndex(activePuzzleIndex + 1)}
                className="btn-champagne inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-primary/40 bg-primary/14 px-3.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/22 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-9"
              >
                <span>Next Tactic</span>
                <ChevronRight className="size-3.5 text-primary" aria-hidden="true" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleHint}
                  disabled={solved}
                  className="btn-champagne inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/18 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 disabled:pointer-events-none disabled:opacity-40 sm:min-h-9"
                >
                  <Lightbulb className="size-3.5 text-primary" aria-hidden="true" />
                  <span>Hint</span>
                </button>
                <button
                  type="button"
                  onClick={handleSolution}
                  disabled={solved}
                  className="btn-champagne inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.1] bg-surface/80 px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 disabled:pointer-events-none disabled:opacity-40 sm:min-h-9"
                >
                  <Eye className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>Solution</span>
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyPgn}
              disabled={moveLog.length === 0}
              className="btn-champagne inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-primary/25 bg-primary/[0.08] px-3.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/16 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 disabled:pointer-events-none disabled:opacity-40 sm:min-h-9"
            >
              {pgnCopied ? (
                <Check className="size-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5 text-primary" aria-hidden="true" />
              )}
              <span>{pgnCopied ? "Copied PGN" : "Copy PGN"}</span>
            </button>
            <button
              type="button"
              onClick={handleUndoSandboxMove}
              disabled={!canUndo}
              className="btn-champagne inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.1] bg-surface/80 px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 disabled:pointer-events-none disabled:opacity-40 sm:min-h-9"
            >
              <Undo2 className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Undo Move</span>
            </button>
          </div>
        )}
      </div>

      {dragState?.active &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            aria-hidden="true"
            data-drag-ghost="true"
            data-touch-lifted={dragState.pointerType === "touch" ? "true" : "false"}
            className="pointer-events-none fixed left-0 top-0 z-[95] flex size-14 items-center justify-center drop-shadow-[0_12px_20px_rgba(0,0,0,0.75)]"
            style={{
              transform: `translate3d(${dragState.x}px, ${
                dragState.y - (dragState.pointerType === "touch" ? TOUCH_DRAG_LIFT_PX : 0)
              }px, 0) translate(-50%, -50%) scale(${dragState.pointerType === "touch" ? 1.24 : 1.12})`,
            }}
          >
            <PieceSvg piece={dragState.piece} />
          </div>,
          document.body,
        )}
    </div>
  );
});

export default ChessBoard;

export type Color = "w" | "b";
export type PieceType = "k" | "q" | "r" | "b" | "n" | "p";
export type Piece = { color: Color; type: PieceType };
export type Square = string;
export type BoardMap = Record<string, Piece>;

export type PuzzleStep = {
  playerFrom: Square;
  playerTo: Square;
  playerSan: string;
  replyFrom?: Square;
  replyTo?: Square;
  replySan?: string;
  hintText: string;
  successText: string;
};

export type PuzzleDifficulty = "Tactical" | "Club" | "Master";

export type ChessPuzzle = {
  id: string;
  title: string;
  source: string;
  difficulty: PuzzleDifficulty;
  motif: string;
  prompt: string;
  fen: string;
  turn: Color;
  steps: PuzzleStep[];
  wrongStepHints: readonly [string, string];
  solutionIntro: string;
  solutionReplyNote: string;
  solutionSummary: string;
};

export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
export const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"] as const;

export const STANDARD_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

/**
 * Paul Morphy's Opera Game (Paris, 1858) — classic forced Queen Sacrifice Mate in 2:
 * 1. Qb8+! Nxb8 2. Rd8#
 */
export const SIGNATURE_PUZZLE: ChessPuzzle = {
  id: "opera-game-mate-in-2",
  title: "The Opera Game Finish",
  source: "Morphy · Paris 1858",
  difficulty: "Master",
  motif: "Back-Rank Deflection",
  prompt: "White to move. Find the winning tactic (Mate in 2).",
  fen: "4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4",
  turn: "w",
  steps: [
    {
      playerFrom: "b3",
      playerTo: "b8",
      playerSan: "1. Qb8+!",
      replyFrom: "d7",
      replyTo: "b8",
      replySan: "1... Nxb8",
      hintText: "Look for a bold queen sacrifice on the 8th rank to deflect the knight off d7.",
      successText: "Brilliant! 1. Qb8+! Nxb8 opens the d-file. Deliver checkmate.",
    },
    {
      playerFrom: "d1",
      playerTo: "d8",
      playerSan: "2. Rd8#",
      hintText: "Use your rook on d1; your g5 bishop defends the mating square.",
      successText: "Checkmate! 2. Rd8#, a classic back-rank deflection finish.",
    },
  ],
  wrongStepHints: [
    "Not the winning tactic. Look for a forcing queen check on the 8th rank.",
    "Not quite. The d-file is open for an immediate checkmate.",
  ],
  solutionIntro: "Solution: 1. Qb8+!, deflecting the d7 knight.",
  solutionReplyNote: "1... Nxb8, Black's only legal reply.",
  solutionSummary: "Solution: 1. Qb8+! Nxb8 2. Rd8# (Checkmate).",
};

/**
 * Curated 5-puzzle tactical study gallery — every position has a unique forced reply
 * and immediate checkmate on move 2 (verified by automated rules tests).
 */
export const CHESS_PUZZLES: readonly ChessPuzzle[] = [
  SIGNATURE_PUZZLE,
  {
    id: "anastasia-mate-in-2",
    title: "Anastasia's Mate",
    source: "Classic Study · Rook & Knight",
    difficulty: "Club",
    motif: "Edge-File Sacrifice",
    prompt: "White to move. Open the h-file for checkmate (Mate in 2).",
    fen: "r2q3k/pp2Nppp/8/7Q/8/4R3/PP3PPP/6K1",
    turn: "w",
    steps: [
      {
        playerFrom: "h5",
        playerTo: "h7",
        playerSan: "1. Qxh7+!",
        replyFrom: "h8",
        replyTo: "h7",
        replySan: "1... Kxh7",
        hintText: "Sacrifice the queen on h7 to drag the king onto the open h-file.",
        successText: "Sharp! 1. Qxh7+! Kxh7 exposes the h-file. Swing the rook across for mate.",
      },
      {
        playerFrom: "e3",
        playerTo: "h3",
        playerSan: "2. Rh3#",
        hintText: "Slide the e3 rook to the h-file; your e7 knight seals g8 and g6.",
        successText: "Checkmate! 2. Rh3# completes Anastasia's Mate.",
      },
    ],
    wrongStepHints: [
      "Not the winning tactic. Look for a queen sacrifice on h7 to open the h-file.",
      "Not quite. Bring the rook to the h-file while the knight seals the escape squares.",
    ],
    solutionIntro: "Solution: 1. Qxh7+!, dragging the king onto the h-file.",
    solutionReplyNote: "1... Kxh7, Black's only legal reply.",
    solutionSummary: "Solution: 1. Qxh7+! Kxh7 2. Rh3# (Checkmate).",
  },
  {
    id: "arabian-mate-in-2",
    title: "Arabian Mate Deflection",
    source: "Classic Study · Knight & Rook",
    difficulty: "Tactical",
    motif: "File Clearance",
    prompt: "White to move. Clear the g-file to finish in two (Mate in 2).",
    fen: "2b4k/pp3prp/5N2/q6Q/8/6R1/PP3PPP/6K1",
    turn: "w",
    steps: [
      {
        playerFrom: "h5",
        playerTo: "h7",
        playerSan: "1. Qxh7+!",
        replyFrom: "g7",
        replyTo: "h7",
        replySan: "1... Rxh7",
        hintText: "Sacrifice the queen on h7 to lure Black's defending rook off the g-file.",
        successText: "Clean! 1. Qxh7+! Rxh7 vacates the g-file. Drop the rook onto g8.",
      },
      {
        playerFrom: "g3",
        playerTo: "g8",
        playerSan: "2. Rg8#",
        hintText: "Your f6 knight defends g8; deliver checkmate with the g3 rook.",
        successText: "Checkmate! 2. Rg8#, a textbook Arabian Mate.",
      },
    ],
    wrongStepHints: [
      "Not the winning tactic. Look for a queen sacrifice on h7 to deflect the g7 rook.",
      "Not quite. The g-file is now open for the rook to mate on g8.",
    ],
    solutionIntro: "Solution: 1. Qxh7+!, deflecting the g7 rook off the g-file.",
    solutionReplyNote: "1... Rxh7, Black's only legal reply.",
    solutionSummary: "Solution: 1. Qxh7+! Rxh7 2. Rg8# (Checkmate).",
  },
  {
    id: "philidor-smothered-mate",
    title: "Philidor's Legacy",
    source: "Classic Study · Smothered Mate",
    difficulty: "Master",
    motif: "Queen Sacrifice",
    prompt: "White to move. Trap the king in its own fortress (Mate in 2).",
    fen: "5r1k/pp4pp/2p4N/q7/8/1Q6/PP3PPP/6K1",
    turn: "w",
    steps: [
      {
        playerFrom: "b3",
        playerTo: "g8",
        playerSan: "1. Qg8+!",
        replyFrom: "f8",
        replyTo: "g8",
        replySan: "1... Rxg8",
        hintText: "Offer the queen on g8 where the h6 knight protects it, forcing the rook to block the king.",
        successText: "Clinical! 1. Qg8+! Rxg8 seals the corner. Deliver smothered mate with the knight.",
      },
      {
        playerFrom: "h6",
        playerTo: "f7",
        playerSan: "2. Nf7#",
        hintText: "Jump the knight from h6 to f7 to checkmate the boxed-in king.",
        successText: "Checkmate! 2. Nf7# completes Philidor's Smothered Mate.",
      },
    ],
    wrongStepHints: [
      "Not the winning tactic. Sacrifice the queen on g8 to force the rook onto the escape square.",
      "Not quite. Jump the h6 knight to f7 for smothered checkmate.",
    ],
    solutionIntro: "Solution: 1. Qg8+!, forcing the rook to smother its own king.",
    solutionReplyNote: "1... Rxg8, Black's only legal reply.",
    solutionSummary: "Solution: 1. Qg8+! Rxg8 2. Nf7# (Checkmate).",
  },
  {
    id: "bodens-mate-in-2",
    title: "Boden's Mate",
    source: "Schulder vs Boden · London 1853",
    difficulty: "Club",
    motif: "Crisscross Bishops",
    prompt: "White to move. Rip open the queenside diagonals (Mate in 2).",
    fen: "2kr3r/pp1n1ppp/2n5/8/5B2/5Q2/PP2BPPP/6K1",
    turn: "w",
    steps: [
      {
        playerFrom: "f3",
        playerTo: "c6",
        playerSan: "1. Qxc6+!",
        replyFrom: "b7",
        replyTo: "c6",
        replySan: "1... bxc6",
        hintText: "Capture on c6 with the queen to open the a6-c8 diagonal for your light-squared bishop.",
        successText: "Precise! 1. Qxc6+! bxc6 opens the light-square diagonal. Finish with the bishop.",
      },
      {
        playerFrom: "e2",
        playerTo: "a6",
        playerSan: "2. Ba6#",
        hintText: "Swing the e2 bishop to a6; the f4 bishop already seals c7 and b8.",
        successText: "Checkmate! 2. Ba6#, the iconic crisscross Boden's Mate.",
      },
    ],
    wrongStepHints: [
      "Not the winning tactic. Sacrifice the queen on c6 to open the a6-c8 diagonal.",
      "Not quite. Bring the light-squared bishop to a6 to seal the mating net.",
    ],
    solutionIntro: "Solution: 1. Qxc6+!, opening the a6-c8 diagonal.",
    solutionReplyNote: "1... bxc6, Black's only legal reply.",
    solutionSummary: "Solution: 1. Qxc6+! bxc6 2. Ba6# (Checkmate).",
  },
] as const;

const PIECE_VALUES: Record<PieceType, number> = {
  k: 0,
  q: 9,
  r: 5,
  b: 3,
  n: 3,
  p: 1,
};

const STARTING_COUNTS: Record<Exclude<PieceType, "k">, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const CAPTURE_ORDER: readonly Exclude<PieceType, "k">[] = ["q", "r", "b", "n", "p"];

export type MaterialState = {
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
  whiteAdvantage: number;
};

/**
 * Computes captured pieces and net material balance from a standard Free Play board state.
 * Positive `whiteAdvantage` means White is ahead in material; negative means Black is ahead.
 */
export function computeMaterialState(board: BoardMap): MaterialState {
  const counts: Record<Color, Record<PieceType, number>> = {
    w: { k: 0, q: 0, r: 0, b: 0, n: 0, p: 0 },
    b: { k: 0, q: 0, r: 0, b: 0, n: 0, p: 0 },
  };

  let whiteScore = 0;
  let blackScore = 0;

  for (const piece of Object.values(board)) {
    counts[piece.color][piece.type] += 1;
    if (piece.color === "w") {
      whiteScore += PIECE_VALUES[piece.type];
    } else {
      blackScore += PIECE_VALUES[piece.type];
    }
  }

  const capturedByWhite: PieceType[] = [];
  const capturedByBlack: PieceType[] = [];

  for (const type of CAPTURE_ORDER) {
    const missingBlack = Math.max(0, STARTING_COUNTS[type] - counts.b[type]);
    for (let i = 0; i < missingBlack; i++) {
      capturedByWhite.push(type);
    }
    const missingWhite = Math.max(0, STARTING_COUNTS[type] - counts.w[type]);
    for (let i = 0; i < missingWhite; i++) {
      capturedByBlack.push(type);
    }
  }

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: whiteScore - blackScore,
  };
}

export function squareToCoords(sq: Square): [number, number] {
  const file = sq.charCodeAt(0) - 97;
  const rank = Number(sq[1]) - 1;
  return [file, rank];
}

export function coordsToSquare(file: number, rank: number): Square | null {
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  return `${FILES[file]}${rank + 1}`;
}

export function fenToBoard(fen: string): BoardMap {
  const board: BoardMap = {};
  const placement = fen.split(" ")[0] ?? "";
  const rows = placement.split("/");

  rows.forEach((row, rowIdx) => {
    const rank = 7 - rowIdx;
    let file = 0;
    for (const ch of row) {
      if (ch >= "1" && ch <= "8") {
        file += Number(ch);
      } else {
        const lower = ch.toLowerCase() as PieceType;
        if ("kqrbnp".includes(lower)) {
          const sq = coordsToSquare(file, rank);
          if (sq) {
            board[sq] = {
              color: ch === ch.toUpperCase() ? "w" : "b",
              type: lower,
            };
          }
          file += 1;
        }
      }
    }
  });

  return board;
}

export function applyMove(board: BoardMap, from: Square, to: Square): BoardMap {
  const piece = board[from];
  if (!piece) return board;

  const next: BoardMap = { ...board };
  delete next[from];

  const [, targetRank] = squareToCoords(to);
  const promotedType: PieceType =
    piece.type === "p" && (targetRank === 7 || targetRank === 0) ? "q" : piece.type;

  next[to] = { color: piece.color, type: promotedType };
  return next;
}

function getPseudoLegalMoves(board: BoardMap, from: Square): Square[] {
  const piece = board[from];
  if (!piece) return [];

  const [file, rank] = squareToCoords(from);
  const targets: Square[] = [];
  const enemy: Color = piece.color === "w" ? "b" : "w";

  const addSlide = (directions: [number, number][]) => {
    for (const [df, dr] of directions) {
      let f = file + df;
      let r = rank + dr;
      while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
        const sq = coordsToSquare(f, r)!;
        const occupant = board[sq];
        if (!occupant) {
          targets.push(sq);
        } else {
          if (occupant.color === enemy) targets.push(sq);
          break;
        }
        f += df;
        r += dr;
      }
    }
  };

  switch (piece.type) {
    case "p": {
      const dir = piece.color === "w" ? 1 : -1;
      const startRank = piece.color === "w" ? 1 : 6;
      const oneStep = coordsToSquare(file, rank + dir);
      if (oneStep && !board[oneStep]) {
        targets.push(oneStep);
        const twoStep = coordsToSquare(file, rank + dir * 2);
        if (rank === startRank && twoStep && !board[twoStep]) {
          targets.push(twoStep);
        }
      }
      for (const df of [-1, 1]) {
        const diag = coordsToSquare(file + df, rank + dir);
        if (diag && board[diag]?.color === enemy) {
          targets.push(diag);
        }
      }
      break;
    }
    case "n": {
      const offsets: [number, number][] = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [df, dr] of offsets) {
        const sq = coordsToSquare(file + df, rank + dr);
        if (sq && board[sq]?.color !== piece.color) targets.push(sq);
      }
      break;
    }
    case "b":
      addSlide([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
      break;
    case "r":
      addSlide([[-1, 0], [1, 0], [0, -1], [0, 1]]);
      break;
    case "q":
      addSlide([
        [-1, -1], [-1, 1], [1, -1], [1, 1],
        [-1, 0], [1, 0], [0, -1], [0, 1],
      ]);
      break;
    case "k": {
      for (let df = -1; df <= 1; df++) {
        for (let dr = -1; dr <= 1; dr++) {
          if (df === 0 && dr === 0) continue;
          const sq = coordsToSquare(file + df, rank + dr);
          if (sq && board[sq]?.color !== piece.color) targets.push(sq);
        }
      }
      break;
    }
  }

  return targets;
}

export function isSquareAttacked(board: BoardMap, targetSq: Square, byColor: Color): boolean {
  const [tf, tr] = squareToCoords(targetSq);

  for (const [sq, piece] of Object.entries(board)) {
    if (piece.color !== byColor) continue;
    const [f, r] = squareToCoords(sq);

    if (piece.type === "p") {
      const dir = byColor === "w" ? 1 : -1;
      if (r + dir === tr && Math.abs(f - tf) === 1) return true;
      continue;
    }

    if (getPseudoLegalMoves(board, sq).includes(targetSq)) {
      return true;
    }
  }
  return false;
}

export function isInCheck(board: BoardMap, color: Color): boolean {
  const kingEntry = Object.entries(board).find(
    ([, piece]) => piece.color === color && piece.type === "k"
  );
  if (!kingEntry) return false;
  return isSquareAttacked(board, kingEntry[0], color === "w" ? "b" : "w");
}

export function getLegalMoves(board: BoardMap, from: Square, turn: Color): Square[] {
  const piece = board[from];
  if (!piece || piece.color !== turn) return [];

  return getPseudoLegalMoves(board, from).filter((to) => {
    const next = applyMove(board, from, to);
    return !isInCheck(next, turn);
  });
}

export function hasAnyLegalMove(board: BoardMap, turn: Color): boolean {
  for (const [sq, piece] of Object.entries(board)) {
    if (piece.color === turn && getLegalMoves(board, sq, turn).length > 0) {
      return true;
    }
  }
  return false;
}

export function isCheckmate(board: BoardMap, turn: Color): boolean {
  return isInCheck(board, turn) && !hasAnyLegalMove(board, turn);
}

export function pieceLabel(piece: Piece): string {
  const side = piece.color === "w" ? "White" : "Black";
  const names: Record<PieceType, string> = {
    k: "King",
    q: "Queen",
    r: "Rook",
    b: "Bishop",
    n: "Knight",
    p: "Pawn",
  };
  return `${side} ${names[piece.type]}`;
}

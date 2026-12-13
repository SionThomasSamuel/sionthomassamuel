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

export type ChessPuzzle = {
  id: string;
  title: string;
  source: string;
  prompt: string;
  fen: string;
  turn: Color;
  steps: PuzzleStep[];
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
};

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

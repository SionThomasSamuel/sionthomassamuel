import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Camera, ChevronDown, ChevronUp, Grid2x2, RotateCcw } from "lucide-react";
import { FILES, RANKS, type BoardMap, type Piece, type PieceType, type Square } from "@/lib/chess";
import { damp } from "./motion";
import { usePortfolioMotion } from "./MotionProvider";

/* ============================================================================
   ZERO-WEBGL CSS 3D ISOMETRIC PERSPECTIVE CHESSBOARD
   Enforces strictly ONE WebGL <Canvas> across the entire portfolio (World.tsx).
   Delivers tactile pointer-drag orbit, gentle cursor tilt, beveled obsidian &
   champagne-walnut squares, extruded architectural slab skirts, standing
   geometric Staunton pieces with layered elevation shadows, and 100% parity
   with ChessBoard3DProps.
   ============================================================================ */

export type CameraPreset = "broadcast" | "player" | "top";

export interface ChessBoard3DProps {
  board: BoardMap;
  selected: Square | null;
  legalTargets: Square[];
  lastMove: { from: Square; to: Square } | null;
  hintSquare: Square | null;
  checkedKingSq: Square | null;
  flipped: boolean;
  onSquareSelect: (sq: Square) => void;
  onFallbackTo2D: () => void;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { label: string; rotX: number; rotZ: number; scale: number }
> = {
  broadcast: { label: "Broadcast", rotX: 52, rotZ: -16, scale: 0.86 },
  player: { label: "Player", rotX: 46, rotZ: 0, scale: 0.9 },
  top: { label: "Top-Down", rotX: 12, rotZ: 0, scale: 0.94 },
};

const PIECE_NAMES: Record<PieceType, string> = {
  k: "King",
  q: "Queen",
  r: "Rook",
  b: "Bishop",
  n: "Knight",
  p: "Pawn",
};

/**
 * Pure architectural geometric Staunton silhouettes (zero human imagery).
 * Rendered with alabaster-ivory or smoked-obsidian metallic lacquer gradients
 * plus brushed champagne collar accents for unmistakable figure-ground clarity.
 */
const ArchitecturalStauntonSvg = memo(function ArchitecturalStauntonSvg({
  piece,
  uid,
}: {
  piece: Piece;
  uid: string;
}) {
  const isWhite = piece.color === "w";
  const bodyGradId = `${uid}-${piece.color}-body`;
  const rimGradId = `${uid}-${piece.color}-rim`;
  const fillUrl = `url(#${bodyGradId})`;
  const rimUrl = `url(#${rimGradId})`;
  const stroke = isWhite ? "#6E5630" : "#E2C07D";
  const strokeOpacity = isWhite ? 0.52 : 0.45;
  const collarFill = isWhite ? "#C8A462" : "#E2C07D";

  return (
    <svg
      viewBox="0 0 64 80"
      className="h-full w-full overflow-visible"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          {isWhite ? (
            <>
              <stop offset="0%" stopColor="#FFFDF7" />
              <stop offset="48%" stopColor="#E9DEC8" />
              <stop offset="100%" stopColor="#B8A17A" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#434554" />
              <stop offset="45%" stopColor="#1A1923" />
              <stop offset="100%" stopColor="#09090D" />
            </>
          )}
        </linearGradient>
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F5E1B1" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#9C7B41" stopOpacity="0.7" />
        </linearGradient>
      </defs>

      {piece.type === "p" && (
        <g stroke={stroke} strokeOpacity={strokeOpacity} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M18 72h28l-2.5-6h-23z" fill={fillUrl} />
          <path d="M22 66c3-8 4-16 4.5-24h11c.5 8 1.5 16 4.5 24z" fill={fillUrl} />
          <rect x="24" y="40" width="16" height="4" rx="2" fill={collarFill} stroke="none" />
          <circle cx="32" cy="30" r="9.5" fill={fillUrl} />
          <path d="M27.5 25a6.5 6.5 0 0 1 6.5-1.5" fill="none" stroke={rimUrl} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {piece.type === "r" && (
        <g stroke={stroke} strokeOpacity={strokeOpacity} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M16 72h32l-3-7H19z" fill={fillUrl} />
          <path d="M20 65l2.5-31h19L44 65z" fill={fillUrl} />
          <rect x="19.5" y="33" width="25" height="3.8" rx="1.5" fill={collarFill} stroke="none" />
          <path d="M17 20h6v6h6v-6h6v6h6v-6h6v13H17z" fill={fillUrl} />
          <line x1="22" y1="39" x2="20" y2="62" stroke={rimUrl} strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
        </g>
      )}

      {piece.type === "n" && (
        <g stroke={stroke} strokeOpacity={strokeOpacity} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M16 72h32l-3-7H19z" fill={fillUrl} />
          <rect x="20" y="61" width="24" height="4" rx="1.6" fill={collarFill} stroke="none" />
          <path
            d="M21 61c1-12 2.5-22 6-30l-7.5 4.5-4.5-5 10.5-12 1.5-7 7 5.5c9 2 13 10 13 21v23z"
            fill={fillUrl}
          />
          <path d="M29 22c6 3 9 9.5 9.5 18.5" fill="none" stroke={rimUrl} strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          <circle cx="26.5" cy="24.5" r="1.4" fill={isWhite ? "#6E5630" : "#E2C07D"} stroke="none" />
        </g>
      )}

      {piece.type === "b" && (
        <g stroke={stroke} strokeOpacity={strokeOpacity} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M16 72h32l-3-7H19z" fill={fillUrl} />
          <path d="M21 65c3-9 4.5-17 5-25h12c.5 8 2 16 5 25z" fill={fillUrl} />
          <rect x="22.5" y="38.5" width="19" height="4" rx="2" fill={collarFill} stroke="none" />
          <path d="M32 13c7.5 6 11 13.5 10 25.5H22C21 26.5 24.5 19 32 13z" fill={fillUrl} />
          <line x1="36.5" y1="21.5" x2="29" y2="29" stroke={isWhite ? "#6E5630" : "#E2C07D"} strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="11" r="3.4" fill={collarFill} stroke={stroke} strokeWidth="1" />
        </g>
      )}

      {piece.type === "q" && (
        <g stroke={stroke} strokeOpacity={strokeOpacity} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M15 72h34l-3.2-7H18.2z" fill={fillUrl} />
          <path d="M20 65c3-10 4-18 4.5-27h15c.5 9 1.5 17 4.5 27z" fill={fillUrl} />
          <rect x="21.5" y="35.5" width="21" height="4.2" rx="2" fill={collarFill} stroke="none" />
          <path d="M16 18l8 11 8-14 8 14 8-11-3.5 18h-25z" fill={fillUrl} />
          <circle cx="16" cy="16.5" r="2.6" fill={collarFill} stroke={stroke} strokeWidth="1" />
          <circle cx="32" cy="12.5" r="3" fill={collarFill} stroke={stroke} strokeWidth="1" />
          <circle cx="48" cy="16.5" r="2.6" fill={collarFill} stroke={stroke} strokeWidth="1" />
        </g>
      )}

      {piece.type === "k" && (
        <g stroke={stroke} strokeOpacity={strokeOpacity} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M14 72h36l-3.2-7H17.2z" fill={fillUrl} />
          <path d="M19.5 65c3-10 4.2-19 4.7-28h15.6c.5 9 1.7 18 4.7 28z" fill={fillUrl} />
          <rect x="21" y="34.5" width="22" height="4.2" rx="2" fill={collarFill} stroke="none" />
          <path d="M20.5 34.5l-2.5-11.5c5.5-2.5 10.5-1.5 14 2.5 3.5-4 8.5-5 14-2.5l-2.5 11.5z" fill={fillUrl} />
          <rect x="29.8" y="8" width="4.4" height="14.5" rx="1" fill={collarFill} stroke={stroke} strokeWidth="1" />
          <rect x="25.2" y="12.2" width="13.6" height="4.2" rx="1" fill={collarFill} stroke={stroke} strokeWidth="1" />
        </g>
      )}
    </svg>
  );
});

export default function ChessBoard3D({
  board,
  selected,
  legalTargets,
  lastMove,
  hintSquare,
  checkedKingSq,
  flipped,
  onSquareSelect,
  onFallbackTo2D,
}: ChessBoard3DProps) {
  const [preset, setPreset] = useState<CameraPreset>("broadcast");
  const [controlsOpen, setControlsOpen] = useState(true);
  const { reduced } = usePortfolioMotion();

  const stageRef = useRef<HTMLDivElement>(null);
  const dragMovedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const curPoseRef = useRef({
    rotX: CAMERA_PRESETS.broadcast.rotX,
    rotZ: CAMERA_PRESETS.broadcast.rotZ,
    scale: CAMERA_PRESETS.broadcast.scale,
  });
  const tgtPoseRef = useRef({
    rotX: CAMERA_PRESETS.broadcast.rotX,
    rotZ: CAMERA_PRESETS.broadcast.rotZ,
    scale: CAMERA_PRESETS.broadcast.scale,
  });
  const hoverOffsetRef = useRef({ dx: 0, dz: 0 });
  const draggingRef = useRef(false);

  const legalSet = useMemo(() => new Set(legalTargets), [legalTargets]);

  const applyPoseToDom = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const { rotX, rotZ, scale } = curPoseRef.current;
    el.style.setProperty("--board-rx", `${rotX.toFixed(2)}deg`);
    el.style.setProperty("--board-rz", `${rotZ.toFixed(2)}deg`);
    el.style.setProperty("--board-neg-rx", `${(-rotX).toFixed(2)}deg`);
    el.style.setProperty("--board-neg-rz", `${(-rotZ).toFixed(2)}deg`);
    el.style.setProperty("--board-scale", scale.toFixed(3));
    const shadowX = Math.sin((rotZ * Math.PI) / 180) * 14 + 6;
    const shadowY = Math.cos((rotX * Math.PI) / 180) * 10 + 7;
    el.style.setProperty("--piece-shx", `${shadowX.toFixed(1)}px`);
    el.style.setProperty("--piece-shy", `${shadowY.toFixed(1)}px`);
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafRef.current !== null || typeof window === "undefined") return;
    lastTimeRef.current = performance.now();

    const tick = (now: number) => {
      if (document.hidden) {
        rafRef.current = null;
        return;
      }
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;

      const desiredX = tgtPoseRef.current.rotX + (draggingRef.current ? 0 : hoverOffsetRef.current.dx);
      const desiredZ = tgtPoseRef.current.rotZ + (draggingRef.current ? 0 : hoverOffsetRef.current.dz);
      const desiredScale = tgtPoseRef.current.scale;

      if (reduced) {
        curPoseRef.current.rotX = desiredX;
        curPoseRef.current.rotZ = desiredZ;
        curPoseRef.current.scale = desiredScale;
      } else {
        curPoseRef.current.rotX = damp(curPoseRef.current.rotX, desiredX, dt, 8.2);
        curPoseRef.current.rotZ = damp(curPoseRef.current.rotZ, desiredZ, dt, 8.2);
        curPoseRef.current.scale = damp(curPoseRef.current.scale, desiredScale, dt, 8.2);
      }

      applyPoseToDom();

      const settled =
        Math.abs(curPoseRef.current.rotX - desiredX) < 0.05 &&
        Math.abs(curPoseRef.current.rotZ - desiredZ) < 0.05 &&
        Math.abs(curPoseRef.current.scale - desiredScale) < 0.002;

      if (settled) {
        curPoseRef.current.rotX = desiredX;
        curPoseRef.current.rotZ = desiredZ;
        curPoseRef.current.scale = desiredScale;
        applyPoseToDom();
        rafRef.current = null;
      } else {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [applyPoseToDom, reduced]);

  // Update target camera orientation when preset or flip changes
  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    tgtPoseRef.current.rotX = cfg.rotX;
    tgtPoseRef.current.rotZ = cfg.rotZ + (flipped ? 180 : 0);
    tgtPoseRef.current.scale = cfg.scale;
    ensureLoop();
  }, [ensureLoop, flipped, preset]);

  // Cleanup animation frame on unmount
  useEffect(() => {
    applyPoseToDom();
    return () => {
      if (rafRef.current !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [applyPoseToDom]);

  // Pointer drag orbit & subtle cursor parallax tilt
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    let pointerId = -1;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-controls-bar]")) return;
      draggingRef.current = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragMovedRef.current = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (draggingRef.current && e.pointerId === pointerId) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6) {
          dragMovedRef.current = true;
        }
        if (dragMovedRef.current) {
          tgtPoseRef.current.rotZ -= dx * 0.42;
          tgtPoseRef.current.rotX = Math.max(10, Math.min(68, tgtPoseRef.current.rotX - dy * 0.34));
          ensureLoop();
        }
        return;
      }

      if (!reduced) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          hoverOffsetRef.current.dz = -nx * 3.8;
          hoverOffsetRef.current.dx = -ny * 3.2;
          ensureLoop();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === pointerId) {
        draggingRef.current = false;
        pointerId = -1;
        if (dragMovedRef.current) {
          window.setTimeout(() => {
            dragMovedRef.current = false;
          }, 0);
        }
      }
    };

    const onPointerLeave = () => {
      hoverOffsetRef.current.dx = 0;
      hoverOffsetRef.current.dz = 0;
      ensureLoop();
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [ensureLoop, reduced]);

  const handleReset = useCallback(() => {
    const cfg = CAMERA_PRESETS[preset];
    tgtPoseRef.current.rotX = cfg.rotX;
    tgtPoseRef.current.rotZ = cfg.rotZ + (flipped ? 180 : 0);
    tgtPoseRef.current.scale = cfg.scale;
    hoverOffsetRef.current.dx = 0;
    hoverOffsetRef.current.dz = 0;
    ensureLoop();
  }, [ensureLoop, flipped, preset]);

  const handleSquareClick = useCallback(
    (sq: Square) => {
      if (dragMovedRef.current) {
        dragMovedRef.current = false;
        return;
      }
      onSquareSelect(sq);
    },
    [onSquareSelect],
  );

  const squareCells = useMemo(() => {
    const out: Array<{ sq: Square; fileIdx: number; rankIdx: number; file: string; rank: string; isLight: boolean }> = [];
    RANKS.forEach((rank, rankIdx) => {
      FILES.forEach((file, fileIdx) => {
        out.push({
          sq: `${file}${rank}`,
          fileIdx,
          rankIdx,
          file,
          rank,
          isLight: (fileIdx + rankIdx) % 2 === 0,
        });
      });
    });
    return out;
  }, []);

  return (
    <div
      ref={stageRef}
      role="region"
      aria-label="Interactive 3D Staunton chessboard"
      data-scene-ready="true"
      data-renderer="css-3d"
      data-camera-preset={preset}
      className="relative flex aspect-square w-full select-none items-center justify-center overflow-hidden rounded-xl border border-white/[0.1] bg-[radial-gradient(circle_at_50%_38%,rgba(226,192,125,0.11)_0%,rgba(12,13,20,0.96)_58%,#06060A_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] touch-none"
      style={{
        perspective: "1180px",
        perspectiveOrigin: "50% 42%",
      }}
    >
      {/* Subtle architectural cyan-obsidian ambient grid aura beneath the plinth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            "linear-gradient(rgba(56,225,245,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(226,192,125,0.06) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
          maskImage: "radial-gradient(circle at 50% 46%, black 22%, transparent 74%)",
        }}
      />

      {/* CSS 3D Isometric Board Assembly */}
      <div
        className="relative h-[82%] w-[82%] will-change-transform"
        style={{
          transformStyle: "preserve-3d",
          transform:
            "scale(var(--board-scale, 0.86)) rotateX(var(--board-rx, 52deg)) rotateZ(var(--board-rz, -16deg))",
        }}
      >
        {/* Ground contact drop shadow beneath elevated obsidian slab */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 rounded-xl bg-black/80 blur-2xl"
          style={{ transform: "translateZ(-28px)" }}
        />

        {/* Thick Architectural Plinth Side Skirts (4 extruded 3D bevel walls) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-10px] bottom-[-10px] h-[22px] origin-bottom border-t border-[#E2C07D]/40 bg-gradient-to-b from-[#171620] via-[#0B0B11] to-[#050507]"
          style={{ transform: "rotateX(-90deg)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-10px] top-[-10px] h-[22px] origin-top border-b border-[#E2C07D]/30 bg-gradient-to-t from-[#14131B] to-[#06060A]"
          style={{ transform: "rotateX(90deg)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[-10px] left-[-10px] w-[22px] origin-left border-r border-[#E2C07D]/35 bg-gradient-to-l from-[#171620] to-[#06060A]"
          style={{ transform: "rotateY(90deg)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[-10px] right-[-10px] w-[22px] origin-right border-l border-[#E2C07D]/35 bg-gradient-to-r from-[#171620] to-[#06060A]"
          style={{ transform: "rotateY(-90deg)" }}
        />

        {/* Outer Brushed Champagne-Gold & Honed Obsidian Bevel Frame */}
        <div
          className="relative grid h-full w-full grid-cols-8 grid-rows-8 rounded-[6px] border-2 border-[#E2C07D]/55 bg-[#0A0A10] p-[2.2%] shadow-[0_0_0_6px_#0D0D14,0_0_0_7px_rgba(226,192,125,0.28),inset_0_2px_10px_rgba(0,0,0,0.85)]"
          style={{ transformStyle: "preserve-3d" }}
        >
          {squareCells.map(({ sq, fileIdx, rankIdx, file, rank, isLight }) => {
            const occupant = board[sq];
            const isSelected = selected === sq;
            const isTarget = legalSet.has(sq);
            const isLast = lastMove?.from === sq || lastMove?.to === sq;
            const isHint = hintSquare === sq && !isSelected;
            const isChecked = checkedKingSq === sq;

            const showFileLabel = flipped ? rankIdx === 0 : rankIdx === 7;
            const showRankLabel = flipped ? fileIdx === 7 : fileIdx === 0;

            const baseBg = isLight
              ? "linear-gradient(145deg, #DAC39C 0%, #BFA378 55%, #A3865B 100%)"
              : "linear-gradient(145deg, #252533 0%, #161620 55%, #0E0E15 100%)";

            const stateOverlay = isChecked
              ? "radial-gradient(circle, rgba(220,68,58,0.68) 0%, rgba(127,29,29,0.82) 100%)"
              : isSelected
                ? "linear-gradient(145deg, rgba(242,209,138,0.9) 0%, rgba(188,144,68,0.88) 100%)"
                : isHint
                  ? "linear-gradient(145deg, rgba(56,225,245,0.42) 0%, rgba(226,192,125,0.52) 100%)"
                  : isLast
                    ? "linear-gradient(145deg, rgba(226,192,125,0.34) 0%, rgba(110,84,38,0.42) 100%)"
                    : undefined;

            const pieceLabel = occupant
              ? `${occupant.color === "w" ? "White" : "Black"} ${PIECE_NAMES[occupant.type]}`
              : "Empty";

            return (
              <button
                key={sq}
                type="button"
                aria-label={`${sq}, ${pieceLabel}${isSelected ? ", selected" : ""}${isTarget ? ", legal move" : ""}${isChecked ? ", in check" : ""}`}
                aria-pressed={isSelected}
                onClick={() => handleSquareClick(sq)}
                className="group relative flex h-full w-full items-center justify-center border border-white/[0.04] p-0 focus-visible:z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/90"
                style={{
                  backgroundImage: stateOverlay ? `${stateOverlay}, ${baseBg}` : baseBg,
                  boxShadow: isSelected
                    ? "inset 0 0 0 2px rgba(255,248,225,0.85), inset 0 -4px 8px rgba(0,0,0,0.28)"
                    : isLight
                      ? "inset 0 1px 0 rgba(255,250,235,0.45), inset 0 -2px 4px rgba(45,32,12,0.25)"
                      : "inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -2px 5px rgba(0,0,0,0.65)",
                  transformStyle: "preserve-3d",
                }}
              >
                {/* Engraved coordinate markings along edges */}
                {showFileLabel && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-0.5 right-0.5 font-mono text-[8px] font-semibold uppercase leading-none ${
                      isLight ? "text-[#3D2E15]/80" : "text-[#E2C07D]/65"
                    }`}
                    style={{ transform: "rotateZ(var(--board-neg-rz, 16deg))" }}
                  >
                    {file}
                  </span>
                )}
                {showRankLabel && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-0.5 top-0.5 font-mono text-[8px] font-semibold leading-none ${
                      isLight ? "text-[#3D2E15]/80" : "text-[#E2C07D]/65"
                    }`}
                    style={{ transform: "rotateZ(var(--board-neg-rz, 16deg))" }}
                  >
                    {rank}
                  </span>
                )}

                {/* Legal target dot or capture ring */}
                {isTarget && !occupant && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute h-[28%] w-[28%] rounded-full bg-[#F2D28B]/90 shadow-[0_0_10px_rgba(226,192,125,0.85),0_2px_4px_rgba(0,0,0,0.65)] transition-transform group-hover:scale-125"
                    style={{ transform: "translateZ(3px)" }}
                  />
                )}
                {isTarget && occupant && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[8%] rounded-full border-[3px] border-[#F5D692]/90 shadow-[0_0_10px_rgba(226,192,125,0.75)]"
                    style={{ transform: "translateZ(2px)" }}
                  />
                )}

                {/* Standing Geometric Piece + Layered Elevation Shadow */}
                {occupant && (
                  <>
                    {/* Ground contact ambient shadow */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute h-[44%] w-[64%] rounded-full bg-black/60 blur-[3px] transition-all duration-200"
                      style={{
                        transform: isSelected
                          ? "translate(calc(var(--piece-shx, 6px) * 1.15), calc(var(--piece-shy, 8px) * 1.15)) scale(0.86) translateZ(1px)"
                          : "translate(calc(var(--piece-shx, 6px) * 0.45), calc(var(--piece-shy, 8px) * 0.45)) translateZ(1px)",
                        opacity: isSelected ? 0.36 : 0.62,
                      }}
                    />

                    {/* Upright Counter-Rotated Standing Architectural Staunton Piece */}
                    <span
                      className={`pointer-events-none relative flex h-[112%] w-[88%] items-end justify-center transition-transform duration-200 ${
                        isSelected ? "drop-shadow-[0_14px_12px_rgba(0,0,0,0.78)]" : "drop-shadow-[0_6px_5px_rgba(0,0,0,0.72)]"
                      }`}
                      style={{
                        transformOrigin: "50% 78%",
                        transform: isSelected
                          ? "translateZ(22px) rotateZ(var(--board-neg-rz, 16deg)) rotateX(var(--board-neg-rx, -52deg)) translateY(-14%) scale(1.1)"
                          : "translateZ(3px) rotateZ(var(--board-neg-rz, 16deg)) rotateX(var(--board-neg-rx, -52deg)) translateY(-8%)",
                      }}
                    >
                      <ArchitecturalStauntonSvg piece={occupant} uid={`cb3d-${sq}`} />
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapsible Floating Camera Preset & Orbit Control Bar */}
      <div
        data-controls-bar="true"
        className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 flex flex-col items-center gap-1.5"
      >
        {controlsOpen && (
          <div
            role="group"
            aria-label="3D camera presets"
            className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/[0.12] bg-[#08080C]/90 px-1.5 py-1 shadow-[0_12px_28px_-10px_rgba(0,0,0,0.92)] backdrop-blur-md"
          >
            {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => {
              const active = preset === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPreset(key)}
                  className={`min-h-9 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-7 ${
                    active
                      ? "bg-primary/20 text-primary ring-1 ring-primary/50"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {CAMERA_PRESETS[key].label}
                </button>
              );
            })}
            <button
              type="button"
              aria-label="Reset 3D camera view"
              title="Reset camera"
              onClick={handleReset}
              className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:size-7"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Switch to 2D Board"
              title="2D View"
              onClick={onFallbackTo2D}
              className="inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-7"
            >
              <Grid2x2 className="size-3" aria-hidden="true" />
              <span>2D</span>
            </button>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#08080C]/82 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-faint backdrop-blur-sm">
          <span className="hidden sm:inline">Drag to orbit · Click piece &amp; square to move</span>
          <span className="sm:hidden">Drag orbit · Tap to move</span>
          <button
            type="button"
            aria-expanded={controlsOpen}
            aria-label={controlsOpen ? "Collapse 3D camera controls" : "Expand 3D camera controls"}
            onClick={() => setControlsOpen((prev) => !prev)}
            className="inline-flex min-h-7 items-center gap-1 rounded-full px-1.5 text-primary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
          >
            <Camera className="size-3" aria-hidden="true" />
            {controlsOpen ? (
              <ChevronDown className="size-3" aria-hidden="true" />
            ) : (
              <ChevronUp className="size-3" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

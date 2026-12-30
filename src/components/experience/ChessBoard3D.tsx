import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Camera, ChevronDown, ChevronUp, Grid2x2, RotateCcw } from "lucide-react";
import { FILES, RANKS, type BoardMap, type Piece, type PieceType, type Square } from "@/lib/chess";
import { damp } from "./motion";
import { usePortfolioMotion } from "./MotionProvider";

/* ============================================================================
   ZERO-WEBGL CSS 3D ISOMETRIC PERSPECTIVE CHESSBOARD
   Enforces strictly ONE WebGL <Canvas> across the entire portfolio (World.tsx).
   Delivers tactile horizontal-aware pointer orbit (touch-pan-y safe so mobile
   scroll never traps), milled obsidian & champagne-walnut bevels driven by
   semantic CSS tokens, standing geometric Staunton pieces with angle-coupled
   elevation shadows, and full ChessBoard3DProps parity.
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
 * Uses semantic token CSS custom properties with alabaster/obsidian lacquered contrast.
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
  const stroke = isWhite ? "var(--smoked-bronze, #A88754)" : "var(--champagne, #E2C07D)";
  const strokeOpacity = isWhite ? 0.56 : 0.44;
  const collarFill = isWhite ? "var(--champagne-deep, #BFA05F)" : "var(--champagne, #E2C07D)";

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
              <stop offset="0%" stopColor="var(--alabaster, #F6F4EF)" />
              <stop offset="50%" stopColor="#E6DCC6" />
              <stop offset="100%" stopColor="#B8A079" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#3F4150" />
              <stop offset="46%" stopColor="#181820" />
              <stop offset="100%" stopColor="var(--obsidian-void, #050507)" />
            </>
          )}
        </linearGradient>
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--champagne-soft, #F2DDB1)" stopOpacity="0.92" />
          <stop offset="100%" stopColor="var(--smoked-bronze, #A88754)" stopOpacity="0.65" />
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
          <circle cx="26.5" cy="24.5" r="1.4" fill={stroke} stroke="none" />
        </g>
      )}

      {piece.type === "b" && (
        <g stroke={stroke} strokeOpacity={strokeOpacity} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M16 72h32l-3-7H19z" fill={fillUrl} />
          <path d="M21 65c3-9 4.5-17 5-25h12c.5 8 2 16 5 25z" fill={fillUrl} />
          <rect x="22.5" y="38.5" width="19" height="4" rx="2" fill={collarFill} stroke="none" />
          <path d="M32 13c7.5 6 11 13.5 10 25.5H22C21 26.5 24.5 19 32 13z" fill={fillUrl} />
          <line x1="36.5" y1="21.5" x2="29" y2="29" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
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
  const dragResetTimerRef = useRef<number | null>(null);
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
    // Couple subtle key-light sheen shift to board tilt angle
    const sheenX = 50 + Math.sin((rotZ * Math.PI) / 180) * 28;
    const sheenY = 30 + (52 - rotX) * 0.45;
    el.style.setProperty("--board-sheen-x", `${sheenX.toFixed(1)}%`);
    el.style.setProperty("--board-sheen-y", `${sheenY.toFixed(1)}%`);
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

  // Cleanup animation frame and pending drag-reset timer on unmount
  useEffect(() => {
    applyPoseToDom();
    return () => {
      if (rafRef.current !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (dragResetTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(dragResetTimerRef.current);
        dragResetTimerRef.current = null;
      }
    };
  }, [applyPoseToDom]);

  // Pointer drag orbit (touch-pan-y friendly: ignores vertical touch swipes so page scroll never traps)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    let pointerId = -1;
    let pointerType = "mouse";
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-controls-bar]")) return;
      draggingRef.current = true;
      pointerId = e.pointerId;
      pointerType = e.pointerType;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragMovedRef.current = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (draggingRef.current && e.pointerId === pointerId) {
        const totalDx = Math.abs(e.clientX - startX);
        const totalDy = Math.abs(e.clientY - startY);
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;

        // On touchscreens, yield vertical-dominant gestures to native page scrolling
        if (pointerType === "touch" && !dragMovedRef.current && totalDy > 6 && totalDy > totalDx * 1.15) {
          draggingRef.current = false;
          pointerId = -1;
          return;
        }

        if (Math.hypot(totalDx, totalDy) > 6) {
          dragMovedRef.current = true;
        }
        if (dragMovedRef.current) {
          tgtPoseRef.current.rotZ -= dx * 0.42;
          tgtPoseRef.current.rotX = Math.max(10, Math.min(68, tgtPoseRef.current.rotX - dy * 0.32));
          ensureLoop();
        }
        return;
      }

      if (!reduced && e.pointerType === "mouse") {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          hoverOffsetRef.current.dz = -nx * 3.6;
          hoverOffsetRef.current.dx = -Math.max(-1, Math.min(1, ny)) * 3.0;
          ensureLoop();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === pointerId) {
        draggingRef.current = false;
        pointerId = -1;
        if (dragMovedRef.current) {
          if (dragResetTimerRef.current !== null) {
            window.clearTimeout(dragResetTimerRef.current);
          }
          dragResetTimerRef.current = window.setTimeout(() => {
            dragResetTimerRef.current = null;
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
      className="relative flex aspect-square w-full select-none items-center justify-center overflow-hidden rounded-lg border border-border bg-[radial-gradient(ellipse_78%_58%_at_var(--board-sheen-x,50%)_var(--board-sheen-y,32%),color-mix(in_srgb,var(--champagne,#E2C07D)_12%,transparent)_0%,var(--surface,#0A0A0E)_58%,var(--obsidian-void,#050507)_100%)] shadow-[inset_0_1px_0_rgba(246,244,239,0.06)] touch-pan-y"
      style={{
        perspective: "1200px",
        perspectiveOrigin: "50% 42%",
      }}
    >
      {/* Subtle architectural overhead spotlight pool (replaces wallpaper grid overlay) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-75"
        style={{
          background:
            "radial-gradient(ellipse 64% 48% at var(--board-sheen-x, 50%) 36%, color-mix(in srgb, var(--champagne-soft, #F2DDB1) 7%, transparent) 0%, transparent 72%)",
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
          className="pointer-events-none absolute -inset-4 rounded-lg bg-black/80 blur-2xl"
          style={{ transform: "translateZ(-28px)" }}
        />

        {/* Thick Architectural Plinth Side Skirts (4 extruded 3D bevel walls) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-10px] bottom-[-10px] h-[22px] origin-bottom border-t border-[color-mix(in_srgb,var(--champagne,#E2C07D)_42%,transparent)] bg-gradient-to-b from-[#171620] via-[var(--surface,#0A0A0E)] to-[var(--obsidian-void,#050507)]"
          style={{ transform: "rotateX(-90deg)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-10px] top-[-10px] h-[22px] origin-top border-b border-[color-mix(in_srgb,var(--champagne,#E2C07D)_28%,transparent)] bg-gradient-to-t from-[#14131B] to-[var(--obsidian-void,#050507)]"
          style={{ transform: "rotateX(90deg)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[-10px] left-[-10px] w-[22px] origin-left border-r border-[color-mix(in_srgb,var(--champagne,#E2C07D)_32%,transparent)] bg-gradient-to-l from-[#171620] to-[var(--obsidian-void,#050507)]"
          style={{ transform: "rotateY(90deg)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[-10px] right-[-10px] w-[22px] origin-right border-l border-[color-mix(in_srgb,var(--champagne,#E2C07D)_32%,transparent)] bg-gradient-to-r from-[#171620] to-[var(--obsidian-void,#050507)]"
          style={{ transform: "rotateY(-90deg)" }}
        />

        {/* Outer Brushed Champagne-Gold & Honed Obsidian Bevel Frame */}
        <div
          className="relative grid h-full w-full grid-cols-8 grid-rows-8 rounded-[4px] border border-[color-mix(in_srgb,var(--champagne,#E2C07D)_52%,transparent)] bg-[var(--obsidian-plate,#0F0F14)] p-[2.2%] shadow-[0_0_0_6px_var(--surface,#0A0A0E),0_0_0_7px_color-mix(in_srgb,var(--champagne,#E2C07D)_24%,transparent),inset_0_2px_10px_rgba(0,0,0,0.85)]"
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
              ? "linear-gradient(145deg, color-mix(in srgb, var(--champagne-soft, #F2DDB1) 76%, var(--smoked-bronze, #A88754)) 0%, color-mix(in srgb, var(--champagne, #E2C07D) 52%, var(--smoked-bronze, #A88754)) 55%, color-mix(in srgb, var(--smoked-bronze, #A88754) 88%, var(--obsidian-void, #050507)) 100%)"
              : "linear-gradient(145deg, color-mix(in srgb, var(--secondary, #15151B) 92%, var(--platinum, #D8DFE8) 8%) 0%, var(--obsidian-plate, #0F0F14) 55%, var(--obsidian-void, #050507) 100%)";

            const stateOverlay = isChecked
              ? "radial-gradient(circle, rgba(217,101,94,0.72) 0%, rgba(127,29,29,0.82) 100%)"
              : isSelected
                ? "linear-gradient(145deg, color-mix(in srgb, var(--champagne-soft, #F2DDB1) 88%, transparent) 0%, color-mix(in srgb, var(--champagne-deep, #BFA05F) 88%, transparent) 100%)"
                : isHint
                  ? "linear-gradient(145deg, color-mix(in srgb, var(--xray-cyan, #67E8F9) 38%, transparent) 0%, color-mix(in srgb, var(--champagne, #E2C07D) 48%, transparent) 100%)"
                  : isLast
                    ? "linear-gradient(145deg, color-mix(in srgb, var(--champagne, #E2C07D) 32%, transparent) 0%, color-mix(in srgb, var(--smoked-bronze, #A88754) 40%, transparent) 100%)"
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
                className="group relative flex h-full w-full items-center justify-center border border-white/[0.035] p-0 focus-visible:z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/90"
                style={{
                  backgroundImage: stateOverlay ? `${stateOverlay}, ${baseBg}` : baseBg,
                  boxShadow: isSelected
                    ? "inset 0 0 0 2px rgba(246,244,239,0.86), inset 0 -4px 8px rgba(0,0,0,0.28)"
                    : isLight
                      ? "inset 0 1px 0 rgba(255,250,235,0.42), inset 0 -2px 4px rgba(45,32,12,0.26)"
                      : "inset 0 1px 0 rgba(255,255,255,0.07), inset 0 -2px 5px rgba(0,0,0,0.68)",
                  transformStyle: "preserve-3d",
                }}
              >
                {/* Engraved coordinate markings along outer edges */}
                {showFileLabel && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-0.5 right-0.5 font-mono text-[11px] font-medium uppercase leading-none ${
                      isLight ? "text-[#3D2E15]/85" : "text-[color-mix(in_srgb,var(--champagne,#E2C07D)_72%,transparent)]"
                    }`}
                    style={{ transform: "rotateZ(var(--board-neg-rz, 16deg))" }}
                  >
                    {file}
                  </span>
                )}
                {showRankLabel && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-0.5 top-0.5 font-mono text-[11px] font-medium leading-none ${
                      isLight ? "text-[#3D2E15]/85" : "text-[color-mix(in_srgb,var(--champagne,#E2C07D)_72%,transparent)]"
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
                    className="pointer-events-none absolute h-[26%] w-[26%] rounded-full bg-[var(--champagne-soft,#F2DDB1)] shadow-[0_2px_6px_rgba(0,0,0,0.72)] transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-125"
                    style={{ transform: "translateZ(3px)" }}
                  />
                )}
                {isTarget && occupant && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[8%] rounded-full border-[2.5px] border-[var(--champagne-soft,#F2DDB1)]/90 shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
                    style={{ transform: "translateZ(2px)" }}
                  />
                )}

                {/* Standing Geometric Piece + Angle-Coupled Elevation Shadow */}
                {occupant && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute h-[44%] w-[64%] rounded-full bg-black/62 blur-[3px] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{
                        transform: isSelected
                          ? "translate(calc(var(--piece-shx, 6px) * 1.15), calc(var(--piece-shy, 8px) * 1.15)) scale(0.86) translateZ(1px)"
                          : "translate(calc(var(--piece-shx, 6px) * 0.45), calc(var(--piece-shy, 8px) * 0.45)) translateZ(1px)",
                        opacity: isSelected ? 0.36 : 0.64,
                      }}
                    />

                    <span
                      className={`pointer-events-none relative flex h-[112%] w-[88%] items-end justify-center transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isSelected ? "drop-shadow-[0_14px_12px_rgba(0,0,0,0.78)]" : "drop-shadow-[0_6px_5px_rgba(0,0,0,0.72)]"
                      }`}
                      style={{
                        transformOrigin: "50% 78%",
                        transform: isSelected
                          ? "translateZ(22px) rotateZ(var(--board-neg-rz, 16deg)) rotateX(var(--board-neg-rx, -52deg)) translateY(-14%) scale(1.08)"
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

      {/* Collapsible Architectural Camera Control Strip */}
      <div
        data-controls-bar="true"
        className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 flex flex-col items-center gap-1.5"
      >
        {controlsOpen && (
          <div
            role="group"
            aria-label="3D camera presets"
            className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-sm border border-border bg-[var(--obsidian-void,#050507)]/92 px-1.5 py-1 shadow-[0_12px_28px_-12px_rgba(0,0,0,0.9)]"
          >
            {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => {
              const active = preset === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPreset(key)}
                  className={`min-h-9 rounded-[3px] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-7 ${
                    active
                      ? "bg-primary/18 text-primary"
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
              className="inline-flex size-9 items-center justify-center rounded-[3px] text-muted-foreground transition-colors duration-150 hover:bg-white/[0.06] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:size-7"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Switch to 2D Board"
              title="2D View"
              onClick={onFallbackTo2D}
              className="inline-flex min-h-9 items-center gap-1 rounded-[3px] px-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground transition-colors duration-150 hover:bg-white/[0.06] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-h-7"
            >
              <Grid2x2 className="size-3.5" aria-hidden="true" />
              <span>2D</span>
            </button>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2 rounded-sm border border-border bg-[var(--obsidian-void,#050507)]/88 px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-faint sm:text-[11px]">
          <span className="hidden sm:inline">Drag to orbit · Click piece &amp; square to move</span>
          <span className="sm:hidden">Drag orbit · Tap to move</span>
          <button
            type="button"
            aria-expanded={controlsOpen}
            aria-label={controlsOpen ? "Collapse 3D camera controls" : "Expand 3D camera controls"}
            onClick={() => setControlsOpen((prev) => !prev)}
            className="inline-flex min-h-7 items-center gap-1 rounded-[3px] px-1.5 text-primary transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
          >
            <Camera className="size-3.5" aria-hidden="true" />
            {controlsOpen ? (
              <ChevronDown className="size-3.5" aria-hidden="true" />
            ) : (
              <ChevronUp className="size-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

import {
  Component,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { Camera, ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import { FILES, RANKS, type BoardMap, type Piece, type PieceType, type Square } from "@/lib/chess";
import { detectWebGLCapability, getGpuProfile, type GpuProfile } from "./gpuTier";
import { damp } from "./motion";
import { usePortfolioMotion } from "./MotionProvider";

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
  { label: string; polar: number; azimuthOffset: number; distance: number }
> = {
  broadcast: { label: "Broadcast", polar: 0.9, azimuthOffset: 0.34, distance: 10.6 },
  player: { label: "Player", polar: 0.86, azimuthOffset: 0, distance: 9.8 },
  top: { label: "Top-Down", polar: 0.14, azimuthOffset: 0, distance: 10.9 },
};

const SQUARE_SIZE = 1;
const BOARD_ORIGIN_OFFSET = 3.5;

function squareToWorld(sq: Square): [number, number] {
  const fileIdx = sq.charCodeAt(0) - 97; // a=0..h=7
  const rankIdx = Number(sq[1]) - 1; // 1=0..8=7
  const x = (fileIdx - BOARD_ORIGIN_OFFSET) * SQUARE_SIZE;
  const z = (BOARD_ORIGIN_OFFSET - rankIdx) * SQUARE_SIZE;
  return [x, z];
}

function createLatheProfile(coords: Array<[number, number]>, segments: number): THREE.LatheGeometry {
  const pts = coords.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

function createKnightHeadGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.18, 0.24);
  shape.lineTo(0.18, 0.24);
  shape.bezierCurveTo(0.24, 0.42, 0.21, 0.66, 0.13, 0.84);
  // Ears
  shape.lineTo(0.16, 0.99);
  shape.lineTo(0.05, 0.91);
  // Forehead & snout
  shape.bezierCurveTo(-0.04, 0.9, -0.15, 0.83, -0.24, 0.72);
  shape.lineTo(-0.27, 0.63);
  shape.lineTo(-0.15, 0.59);
  // Jaw & throat curve
  shape.bezierCurveTo(-0.07, 0.58, -0.05, 0.52, -0.1, 0.43);
  shape.bezierCurveTo(-0.16, 0.36, -0.19, 0.3, -0.18, 0.24);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.translate(0, 0, -0.07);
  // Align snout along -Z (facing Black when White)
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(0, 0, 0, 0.58)");
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.28)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface Chess3DAssets {
  squareGeo: THREE.BoxGeometry;
  targetDotGeo: THREE.CylinderGeometry;
  targetRingGeo: THREE.RingGeometry;
  contactShadowGeo: THREE.PlaneGeometry;
  contactShadowMat: THREE.MeshBasicMaterial;
  whitePieceMat: THREE.MeshPhysicalMaterial;
  blackPieceMat: THREE.MeshPhysicalMaterial;
  brassCollarMat: THREE.MeshPhysicalMaterial;
  feltBaseMat: THREE.MeshStandardMaterial;
  lightSquareMat: THREE.MeshPhysicalMaterial;
  darkSquareMat: THREE.MeshPhysicalMaterial;
  selectedSquareMat: THREE.MeshPhysicalMaterial;
  lastMoveSquareMat: THREE.MeshPhysicalMaterial;
  hintSquareMat: THREE.MeshPhysicalMaterial;
  checkedSquareMat: THREE.MeshPhysicalMaterial;
  plinthMat: THREE.MeshPhysicalMaterial;
  goldFrameMat: THREE.MeshPhysicalMaterial;
  targetDotMat: THREE.MeshBasicMaterial;
  targetRingMat: THREE.MeshBasicMaterial;
  feltBaseGeo: THREE.CylinderGeometry;
  collarRingGeo: THREE.TorusGeometry;
  pawnGeo: THREE.LatheGeometry;
  rookBodyGeo: THREE.LatheGeometry;
  rookMerlonGeo: THREE.BoxGeometry;
  knightBaseGeo: THREE.LatheGeometry;
  knightHeadGeo: THREE.ExtrudeGeometry;
  bishopGeo: THREE.LatheGeometry;
  bishopFinialGeo: THREE.SphereGeometry;
  queenBodyGeo: THREE.LatheGeometry;
  queenOrbGeo: THREE.SphereGeometry;
  kingBodyGeo: THREE.LatheGeometry;
  kingCrossVertGeo: THREE.BoxGeometry;
  kingCrossHorizGeo: THREE.BoxGeometry;
  dispose: () => void;
}

function buildChess3DAssets(profile: GpuProfile): Chess3DAssets {
  const segs = profile.latheSegments;
  const aniso = profile.isSoftware ? 0 : 0.75;

  const squareGeo = new THREE.BoxGeometry(0.96, 0.08, 0.96);
  const targetDotGeo = new THREE.CylinderGeometry(0.15, 0.16, 0.025, 24);
  const targetRingGeo = new THREE.RingGeometry(0.34, 0.43, 32);
  targetRingGeo.rotateX(-Math.PI / 2);

  const contactShadowGeo = new THREE.PlaneGeometry(0.84, 0.84);
  contactShadowGeo.rotateX(-Math.PI / 2);
  const contactShadowTex = createContactShadowTexture();
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });

  // Brushed Alabaster Ivory (White pieces)
  const whitePieceMat = new THREE.MeshPhysicalMaterial({
    color: "#F3EBDC",
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 0.85,
    clearcoatRoughness: 0.15,
    envMapIntensity: 1.18,
  });

  // Smoked Obsidian Lacquer (Black pieces)
  const blackPieceMat = new THREE.MeshPhysicalMaterial({
    color: "#16151C",
    roughness: 0.2,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.48,
  });

  // Anisotropic Brushed Champagne Brass Collar & Trim
  const brassCollarMat = new THREE.MeshPhysicalMaterial({
    color: "#E2C07D",
    metalness: 0.94,
    roughness: 0.18,
    anisotropy: aniso,
    envMapIntensity: 1.5,
  });

  const feltBaseMat = new THREE.MeshStandardMaterial({
    color: "#1A1210",
    roughness: 0.92,
    metalness: 0.04,
  });

  // Board squares — Champagne Walnut & Honed Obsidian
  const lightSquareMat = new THREE.MeshPhysicalMaterial({
    color: "#C4AD87",
    roughness: 0.38,
    metalness: 0.08,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.9,
  });

  const darkSquareMat = new THREE.MeshPhysicalMaterial({
    color: "#1A1922",
    roughness: 0.28,
    metalness: 0.22,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.15,
  });

  const selectedSquareMat = new THREE.MeshPhysicalMaterial({
    color: "#E2C07D",
    emissive: "#8A6623",
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.45,
    clearcoat: 0.8,
  });

  const lastMoveSquareMat = new THREE.MeshPhysicalMaterial({
    color: "#6B5836",
    emissive: "#4A3A18",
    emissiveIntensity: 0.35,
    roughness: 0.34,
    metalness: 0.25,
    clearcoat: 0.5,
  });

  const hintSquareMat = new THREE.MeshPhysicalMaterial({
    color: "#D9B66D",
    emissive: "#8C6924",
    emissiveIntensity: 0.5,
    roughness: 0.26,
    metalness: 0.4,
  });

  const checkedSquareMat = new THREE.MeshPhysicalMaterial({
    color: "#7F2A26",
    emissive: "#B93B32",
    emissiveIntensity: 0.6,
    roughness: 0.3,
    metalness: 0.2,
  });

  const plinthMat = new THREE.MeshPhysicalMaterial({
    color: "#0C0C11",
    roughness: 0.28,
    metalness: 0.6,
    clearcoat: 0.9,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.2,
  });

  const goldFrameMat = new THREE.MeshPhysicalMaterial({
    color: "#E2C07D",
    metalness: 0.95,
    roughness: 0.2,
    anisotropy: aniso,
    envMapIntensity: 1.5,
  });

  const targetDotMat = new THREE.MeshBasicMaterial({
    color: "#E5C17B",
    transparent: true,
    opacity: 0.9,
  });

  const targetRingMat = new THREE.MeshBasicMaterial({
    color: "#F3D79B",
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });

  const feltBaseGeo = new THREE.CylinderGeometry(0.31, 0.33, 0.03, segs);
  const collarRingGeo = new THREE.TorusGeometry(0.285, 0.017, 10, segs);
  collarRingGeo.rotateX(Math.PI / 2);

  // Authentic Staunton turned LatheGeometry profiles (all seated flush at y = 0.03 above felt pad)
  const pawnGeo = createLatheProfile(
    [
      [0.001, 0.03],
      [0.29, 0.03],
      [0.29, 0.08],
      [0.24, 0.14],
      [0.19, 0.18],
      [0.14, 0.25],
      [0.11, 0.44],
      [0.16, 0.49],
      [0.1, 0.53],
      [0.145, 0.62],
      [0.135, 0.71],
      [0.07, 0.77],
      [0.001, 0.79],
    ],
    segs,
  );

  const rookBodyGeo = createLatheProfile(
    [
      [0.001, 0.03],
      [0.32, 0.03],
      [0.32, 0.09],
      [0.26, 0.16],
      [0.21, 0.22],
      [0.165, 0.34],
      [0.15, 0.64],
      [0.22, 0.73],
      [0.23, 0.85],
      [0.15, 0.85],
      [0.15, 0.79],
      [0.001, 0.79],
    ],
    segs,
  );
  const rookMerlonGeo = new THREE.BoxGeometry(0.085, 0.1, 0.07);

  const knightBaseGeo = createLatheProfile(
    [
      [0.001, 0.03],
      [0.32, 0.03],
      [0.32, 0.09],
      [0.26, 0.16],
      [0.21, 0.22],
      [0.18, 0.27],
      [0.001, 0.27],
    ],
    segs,
  );
  const knightHeadGeo = createKnightHeadGeometry();

  const bishopGeo = createLatheProfile(
    [
      [0.001, 0.03],
      [0.31, 0.03],
      [0.31, 0.09],
      [0.25, 0.16],
      [0.19, 0.22],
      [0.135, 0.42],
      [0.125, 0.64],
      [0.195, 0.7],
      [0.125, 0.75],
      [0.19, 0.88],
      [0.165, 1.0],
      [0.09, 1.09],
      [0.001, 1.13],
    ],
    segs,
  );
  const bishopFinialGeo = new THREE.SphereGeometry(0.055, 16, 16);

  const queenBodyGeo = createLatheProfile(
    [
      [0.001, 0.03],
      [0.34, 0.03],
      [0.34, 0.1],
      [0.28, 0.17],
      [0.21, 0.24],
      [0.15, 0.5],
      [0.135, 0.78],
      [0.225, 0.85],
      [0.145, 0.91],
      [0.225, 1.08],
      [0.18, 1.13],
      [0.11, 1.17],
      [0.001, 1.2],
    ],
    segs,
  );
  const queenOrbGeo = new THREE.SphereGeometry(0.058, 16, 16);

  const kingBodyGeo = createLatheProfile(
    [
      [0.001, 0.03],
      [0.35, 0.03],
      [0.35, 0.1],
      [0.29, 0.18],
      [0.22, 0.26],
      [0.16, 0.56],
      [0.145, 0.86],
      [0.24, 0.93],
      [0.155, 0.99],
      [0.23, 1.18],
      [0.17, 1.25],
      [0.09, 1.29],
      [0.001, 1.31],
    ],
    segs,
  );
  const kingCrossVertGeo = new THREE.BoxGeometry(0.055, 0.21, 0.055);
  const kingCrossHorizGeo = new THREE.BoxGeometry(0.16, 0.052, 0.055);

  const dispose = () => {
    squareGeo.dispose();
    targetDotGeo.dispose();
    targetRingGeo.dispose();
    contactShadowGeo.dispose();
    contactShadowTex?.dispose();
    contactShadowMat.dispose();
    whitePieceMat.dispose();
    blackPieceMat.dispose();
    brassCollarMat.dispose();
    feltBaseMat.dispose();
    lightSquareMat.dispose();
    darkSquareMat.dispose();
    selectedSquareMat.dispose();
    lastMoveSquareMat.dispose();
    hintSquareMat.dispose();
    checkedSquareMat.dispose();
    plinthMat.dispose();
    goldFrameMat.dispose();
    targetDotMat.dispose();
    targetRingMat.dispose();
    feltBaseGeo.dispose();
    collarRingGeo.dispose();
    pawnGeo.dispose();
    rookBodyGeo.dispose();
    rookMerlonGeo.dispose();
    knightBaseGeo.dispose();
    knightHeadGeo.dispose();
    bishopGeo.dispose();
    bishopFinialGeo.dispose();
    queenBodyGeo.dispose();
    queenOrbGeo.dispose();
    kingBodyGeo.dispose();
    kingCrossVertGeo.dispose();
    kingCrossHorizGeo.dispose();
  };

  return {
    squareGeo,
    targetDotGeo,
    targetRingGeo,
    contactShadowGeo,
    contactShadowMat,
    whitePieceMat,
    blackPieceMat,
    brassCollarMat,
    feltBaseMat,
    lightSquareMat,
    darkSquareMat,
    selectedSquareMat,
    lastMoveSquareMat,
    hintSquareMat,
    checkedSquareMat,
    plinthMat,
    goldFrameMat,
    targetDotMat,
    targetRingMat,
    feltBaseGeo,
    collarRingGeo,
    pawnGeo,
    rookBodyGeo,
    rookMerlonGeo,
    knightBaseGeo,
    knightHeadGeo,
    bishopGeo,
    bishopFinialGeo,
    queenBodyGeo,
    queenOrbGeo,
    kingBodyGeo,
    kingCrossVertGeo,
    kingCrossHorizGeo,
    dispose,
  };
}

/** Procedural obsidian-and-champagne softbox IBL + context-loss resilience (zero external HDR/JSM). */
function ChessStudioEnvironment({
  isSoftware,
  onFirstFrame,
}: {
  isSoftware: boolean;
  onFirstFrame: () => void;
}) {
  const { gl, scene, invalidate } = useThree();
  const paintedRef = useRef(false);

  useFrame(() => {
    if (!paintedRef.current) {
      paintedRef.current = true;
      onFirstFrame();
    }
  });

  useEffect(() => {
    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(gl);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color("#0A0A10");

      const boxGeo = new THREE.BoxGeometry(1, 1, 1);
      const mats: THREE.Material[] = [];
      const addStrip = (
        color: string,
        intensity: number,
        pos: [number, number, number],
        scale: [number, number, number],
      ) => {
        const m = new THREE.MeshBasicMaterial({
          color: new THREE.Color(color).multiplyScalar(intensity),
          toneMapped: false,
        });
        mats.push(m);
        const mesh = new THREE.Mesh(boxGeo, m);
        mesh.position.set(pos[0], pos[1], pos[2]);
        mesh.scale.set(scale[0], scale[1], scale[2]);
        envScene.add(mesh);
      };

      addStrip("#F7E5BC", 3.4, [4, 7, 5], [7, 0.25, 5]);
      addStrip("#FFF8EA", 2.3, [-6, 4, 4], [5, 3, 0.25]);
      addStrip("#CBD5E1", 2.4, [-5, 1.5, -7], [6, 2.5, 0.25]);
      addStrip("#E2C07D", 2.0, [6.5, 1.2, -5], [0.25, 3.5, 5.5]);

      envTarget = pmrem.fromScene(envScene, 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = isSoftware ? 0.6 : 0.9;

      boxGeo.dispose();
      mats.forEach((m) => m.dispose());
      pmrem.dispose();
      invalidate();
    } catch {
      // Safe fallback
    }

    const canvas = gl.domElement;
    const onLost = (e: Event) => e.preventDefault();
    const onRestored = () => invalidate();
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (envTarget) {
        if (scene.environment === envTarget.texture) scene.environment = null;
        envTarget.dispose();
      }
    };
  }, [gl, invalidate, isSoftware, scene]);

  return null;
}

/** Smoothly damped spherical camera rig with pointer-drag orbit, wheel zoom, presets & board flip. */
function ChessCameraRig({
  preset,
  flipped,
  reduceMotion,
  resetTick,
  dragMovedRef,
}: {
  preset: CameraPreset;
  flipped: boolean;
  reduceMotion: boolean;
  resetTick: number;
  dragMovedRef: React.RefObject<boolean>;
}) {
  const { camera, gl, invalidate } = useThree();
  const targetRef = useRef({
    azimuth: CAMERA_PRESETS.broadcast.azimuthOffset,
    polar: CAMERA_PRESETS.broadcast.polar,
    distance: CAMERA_PRESETS.broadcast.distance,
  });
  const currentRef = useRef({
    azimuth: CAMERA_PRESETS.broadcast.azimuthOffset,
    polar: CAMERA_PRESETS.broadcast.polar,
    distance: CAMERA_PRESETS.broadcast.distance,
  });

  // Update target camera when preset, flipped, or reset button changes
  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    const baseAzimuth = flipped ? Math.PI : 0;
    targetRef.current.azimuth = baseAzimuth + cfg.azimuthOffset;
    targetRef.current.polar = cfg.polar;
    targetRef.current.distance = cfg.distance;
    if (reduceMotion) {
      currentRef.current = { ...targetRef.current };
    }
    invalidate();
  }, [flipped, invalidate, preset, reduceMotion, resetTick]);

  // Pointer-drag orbital rotation & subtle wheel zoom
  useEffect(() => {
    const el = gl.domElement;
    let dragging = false;
    let pointerId = -1;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragMovedRef.current = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6) {
        dragMovedRef.current = true;
      }

      if (dragMovedRef.current) {
        targetRef.current.azimuth -= dx * 0.008;
        targetRef.current.polar = THREE.MathUtils.clamp(
          targetRef.current.polar - dy * 0.006,
          0.14,
          1.22,
        );
        invalidate();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      dragging = false;
      pointerId = -1;
    };

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && Math.abs(e.deltaY) < 4) return;
      // Only zoom when user holds Alt/Ctrl or pinches so vertical page scroll stays natural
      if (!e.ctrlKey && !e.altKey) return;
      e.preventDefault();
      targetRef.current.distance = THREE.MathUtils.clamp(
        targetRef.current.distance + e.deltaY * 0.006,
        7.4,
        14.2,
      );
      invalidate();
    };

    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    el.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      el.removeEventListener("wheel", onWheel);
    };
  }, [dragMovedRef, gl, invalidate]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const cur = currentRef.current;
    const tgt = targetRef.current;

    if (reduceMotion) {
      cur.azimuth = tgt.azimuth;
      cur.polar = tgt.polar;
      cur.distance = tgt.distance;
    } else {
      cur.azimuth = damp(cur.azimuth, tgt.azimuth, dt, 7.5);
      cur.polar = damp(cur.polar, tgt.polar, dt, 7.5);
      cur.distance = damp(cur.distance, tgt.distance, dt, 7.5);
    }

    const sinPolar = Math.sin(cur.polar);
    camera.position.set(
      cur.distance * sinPolar * Math.sin(cur.azimuth),
      cur.distance * Math.cos(cur.polar),
      cur.distance * sinPolar * Math.cos(cur.azimuth),
    );
    camera.lookAt(0, 0.18, 0);

    const settled =
      Math.abs(cur.azimuth - tgt.azimuth) < 0.0015 &&
      Math.abs(cur.polar - tgt.polar) < 0.0015 &&
      Math.abs(cur.distance - tgt.distance) < 0.005;
    if (!settled) invalidate();
  });

  return null;
}

const ROOK_MERLON_ANGLES = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI * 2) / 6);
const QUEEN_POINT_ANGLES = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI * 2) / 8);

const StauntonPieceMesh = memo(function StauntonPieceMesh({
  sq,
  piece,
  assets,
  isSelected,
  glideFromSq,
  reduceMotion,
  castShadow,
  onSelect,
}: {
  sq: Square;
  piece: Piece;
  assets: Chess3DAssets;
  isSelected: boolean;
  glideFromSq: Square | null;
  reduceMotion: boolean;
  castShadow: boolean;
  onSelect: (sq: Square, e: ThreeEvent<MouseEvent>) => void;
}) {
  const { invalidate } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const [targetX, targetZ] = squareToWorld(sq);

  // Track smooth glide origin when a piece arrives on `sq`
  const animRef = useRef<{
    x: number;
    z: number;
    y: number;
    fromX: number;
    fromZ: number;
    progress: number;
    gliding: boolean;
  }>({
    x: targetX,
    z: targetZ,
    y: 0,
    fromX: targetX,
    fromZ: targetZ,
    progress: 1,
    gliding: false,
  });

  useEffect(() => {
    if (glideFromSq && !reduceMotion) {
      const [fx, fz] = squareToWorld(glideFromSq);
      animRef.current = {
        x: fx,
        z: fz,
        y: 0,
        fromX: fx,
        fromZ: fz,
        progress: 0,
        gliding: true,
      };
      if (groupRef.current) {
        groupRef.current.position.set(fx, 0, fz);
      }
    } else {
      animRef.current.x = targetX;
      animRef.current.z = targetZ;
      animRef.current.progress = 1;
      animRef.current.gliding = false;
      if (groupRef.current) {
        groupRef.current.position.set(targetX, isSelected ? 0.22 : 0, targetZ);
      }
    }
    invalidate();
  }, [glideFromSq, invalidate, isSelected, reduceMotion, targetX, targetZ]);

  useFrame((_, delta) => {
    const grp = groupRef.current;
    if (!grp) return;
    const dt = Math.min(delta, 0.05);
    const a = animRef.current;
    let needsMore = false;

    if (a.gliding) {
      a.progress = Math.min(1, a.progress + dt * 3.8);
      // Cubic ease-out glide with gentle parabolic lift arc
      const ease = 1 - Math.pow(1 - a.progress, 3);
      a.x = THREE.MathUtils.lerp(a.fromX, targetX, ease);
      a.z = THREE.MathUtils.lerp(a.fromZ, targetZ, ease);
      const arcY = Math.sin(a.progress * Math.PI) * 0.42;
      a.y = arcY;
      if (a.progress >= 1) {
        a.gliding = false;
        a.x = targetX;
        a.z = targetZ;
        a.y = 0;
      } else {
        needsMore = true;
      }
    } else {
      const targetY = isSelected ? 0.22 : 0;
      a.y = reduceMotion ? targetY : damp(a.y, targetY, dt, 12);
      if (Math.abs(a.y - targetY) > 0.002) {
        needsMore = true;
      } else {
        a.y = targetY;
      }
    }

    grp.position.set(a.x, a.y, a.z);
    if (needsMore) invalidate();
  });

  const bodyMat = piece.color === "w" ? assets.whitePieceMat : assets.blackPieceMat;
  const facingY = piece.color === "w" ? 0 : Math.PI;

  const renderCrownDetail = (type: PieceType) => {
    switch (type) {
      case "p":
        return <mesh geometry={assets.pawnGeo} material={bodyMat} castShadow={castShadow} receiveShadow />;
      case "r":
        return (
          <>
            <mesh geometry={assets.rookBodyGeo} material={bodyMat} castShadow={castShadow} receiveShadow />
            {ROOK_MERLON_ANGLES.map((angle) => (
              <mesh
                key={angle}
                geometry={assets.rookMerlonGeo}
                material={bodyMat}
                position={[Math.cos(angle) * 0.185, 0.89, Math.sin(angle) * 0.185]}
                rotation={[0, -angle, 0]}
                castShadow={castShadow}
              />
            ))}
          </>
        );
      case "n":
        return (
          <>
            <mesh geometry={assets.knightBaseGeo} material={bodyMat} castShadow={castShadow} receiveShadow />
            <mesh
              geometry={assets.knightHeadGeo}
              material={bodyMat}
              rotation={[0, facingY, 0]}
              castShadow={castShadow}
              receiveShadow
            />
          </>
        );
      case "b":
        return (
          <>
            <mesh geometry={assets.bishopGeo} material={bodyMat} castShadow={castShadow} receiveShadow />
            <mesh
              geometry={assets.bishopFinialGeo}
              material={piece.color === "b" ? assets.brassCollarMat : bodyMat}
              position={[0, 1.17, 0]}
              castShadow={castShadow}
            />
          </>
        );
      case "q":
        return (
          <>
            <mesh geometry={assets.queenBodyGeo} material={bodyMat} castShadow={castShadow} receiveShadow />
            {QUEEN_POINT_ANGLES.map((angle) => (
              <mesh
                key={angle}
                geometry={assets.bishopFinialGeo}
                material={assets.brassCollarMat}
                position={[Math.cos(angle) * 0.19, 1.13, Math.sin(angle) * 0.19]}
                scale={0.46}
              />
            ))}
            <mesh
              geometry={assets.queenOrbGeo}
              material={assets.brassCollarMat}
              position={[0, 1.24, 0]}
              castShadow={castShadow}
            />
          </>
        );
      case "k":
        return (
          <>
            <mesh geometry={assets.kingBodyGeo} material={bodyMat} castShadow={castShadow} receiveShadow />
            <mesh
              geometry={assets.kingCrossVertGeo}
              material={assets.brassCollarMat}
              position={[0, 1.4, 0]}
              castShadow={castShadow}
            />
            <mesh
              geometry={assets.kingCrossHorizGeo}
              material={assets.brassCollarMat}
              position={[0, 1.44, 0]}
              castShadow={castShadow}
            />
          </>
        );
    }
  };

  return (
    <group
      ref={groupRef}
      position={[targetX, 0, targetZ]}
      onClick={(e) => onSelect(sq, e)}
    >
      {/* Grounding soft contact shadow plane */}
      <mesh
        geometry={assets.contactShadowGeo}
        material={assets.contactShadowMat}
        position={[0, 0.005, 0]}
      />
      {/* Weighted felt base pad */}
      <mesh
        geometry={assets.feltBaseGeo}
        material={assets.feltBaseMat}
        position={[0, 0.015, 0]}
      />
      {/* Brushed champagne brass pedestal accent ring */}
      <mesh
        geometry={assets.collarRingGeo}
        material={assets.brassCollarMat}
        position={[0, 0.088, 0]}
      />
      {renderCrownDetail(piece.type)}
    </group>
  );
});

function ChessScene({
  board,
  selected,
  legalTargets,
  lastMove,
  hintSquare,
  checkedKingSq,
  flipped,
  preset,
  resetTick,
  profile,
  reduceMotion,
  onSquareSelect,
  onFirstFrame,
}: {
  board: BoardMap;
  selected: Square | null;
  legalTargets: Square[];
  lastMove: { from: Square; to: Square } | null;
  hintSquare: Square | null;
  checkedKingSq: Square | null;
  flipped: boolean;
  preset: CameraPreset;
  resetTick: number;
  profile: GpuProfile;
  reduceMotion: boolean;
  onSquareSelect: (sq: Square) => void;
  onFirstFrame: () => void;
}) {
  const { invalidate } = useThree();
  const dragMovedRef = useRef(false);
  const assets = useMemo(() => buildChess3DAssets(profile), [profile]);

  useEffect(() => {
    invalidate();
    return () => {
      assets.dispose();
    };
  }, [assets, invalidate]);

  useEffect(() => {
    invalidate();
  }, [board, checkedKingSq, hintSquare, invalidate, lastMove, legalTargets, selected]);

  const handleInteract = useCallback(
    (sq: Square, e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      if (dragMovedRef.current) return;
      onSquareSelect(sq);
    },
    [onSquareSelect],
  );

  const squares = useMemo(() => {
    const out: Array<{ sq: Square; x: number; z: number; isLight: boolean }> = [];
    for (const rank of RANKS) {
      for (const file of FILES) {
        const sq = `${file}${rank}` as Square;
        const fNum = file.charCodeAt(0) - 97;
        const rNum = Number(rank) - 1;
        const [x, z] = squareToWorld(sq);
        out.push({ sq, x, z, isLight: (fNum + rNum) % 2 === 1 });
      }
    }
    return out;
  }, []);

  const pieces = useMemo(
    () =>
      Object.entries(board) as Array<[Square, Piece]>,
    [board],
  );

  const castShadow = !profile.isSoftware;

  return (
    <>
      <color attach="background" args={["#07070B"]} />
      <ChessStudioEnvironment isSoftware={profile.isSoftware} onFirstFrame={onFirstFrame} />
      <ChessCameraRig
        preset={preset}
        flipped={flipped}
        reduceMotion={reduceMotion}
        resetTick={resetTick}
        dragMovedRef={dragMovedRef}
      />

      {/* 3-Point Horological Studio Lighting */}
      <hemisphereLight args={["#F5E5C2", "#111018", 0.72]} />
      <directionalLight
        position={[5.5, 9.5, 6]}
        intensity={1.65}
        color="#FFF7E8"
        castShadow={castShadow}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-6, 4.5, -6.5]} intensity={0.85} color="#CBD5E1" />
      <pointLight position={[0, 4.5, 0]} intensity={3.2} distance={14} color="#E2C07D" />

      {/* Architectural Recessed Obsidian Plinth + Brushed Gold Perimeter Frame */}
      <group>
        <mesh position={[0, -0.22, 0]} material={assets.plinthMat} receiveShadow>
          <boxGeometry args={[8.76, 0.36, 8.76]} />
        </mesh>
        {/* Brushed Champagne Gold Perimeter Trim Rails */}
        <mesh position={[0, -0.02, -4.22]} material={assets.goldFrameMat}>
          <boxGeometry args={[8.58, 0.055, 0.08]} />
        </mesh>
        <mesh position={[0, -0.02, 4.22]} material={assets.goldFrameMat}>
          <boxGeometry args={[8.58, 0.055, 0.08]} />
        </mesh>
        <mesh position={[-4.22, -0.02, 0]} material={assets.goldFrameMat}>
          <boxGeometry args={[0.08, 0.055, 8.36]} />
        </mesh>
        <mesh position={[4.22, -0.02, 0]} material={assets.goldFrameMat}>
          <boxGeometry args={[0.08, 0.055, 8.36]} />
        </mesh>
      </group>

      {/* 64 Individual Clickable Board Squares */}
      <group>
        {squares.map(({ sq, x, z, isLight }) => {
          const isSelected = selected === sq;
          const isTarget = legalTargets.includes(sq);
          const isLast = lastMove?.from === sq || lastMove?.to === sq;
          const isHint = hintSquare === sq && !isSelected;
          const isChecked = checkedKingSq === sq;
          const occupant = board[sq];

          const mat = isChecked
            ? assets.checkedSquareMat
            : isSelected
              ? assets.selectedSquareMat
              : isHint
                ? assets.hintSquareMat
                : isLast
                  ? assets.lastMoveSquareMat
                  : isLight
                    ? assets.lightSquareMat
                    : assets.darkSquareMat;

          return (
            <group key={sq} position={[x, 0, z]}>
              <mesh
                geometry={assets.squareGeo}
                material={mat}
                position={[0, -0.04, 0]}
                receiveShadow
                onClick={(e) => handleInteract(sq, e)}
              />
              {isTarget && !occupant && (
                <mesh
                  geometry={assets.targetDotGeo}
                  material={assets.targetDotMat}
                  position={[0, 0.016, 0]}
                  onClick={(e) => handleInteract(sq, e)}
                />
              )}
              {isTarget && occupant && (
                <mesh
                  geometry={assets.targetRingGeo}
                  material={assets.targetRingMat}
                  position={[0, 0.015, 0]}
                  onClick={(e) => handleInteract(sq, e)}
                />
              )}
            </group>
          );
        })}
      </group>

      {/* Procedural Composite Staunton Chess Pieces */}
      <group>
        {pieces.map(([sq, piece]) => {
          const isGlidingIn = Boolean(lastMove && lastMove.to === sq);
          return (
            <StauntonPieceMesh
              key={`${piece.color}-${piece.type}-${sq}`}
              sq={sq}
              piece={piece}
              assets={assets}
              isSelected={selected === sq}
              glideFromSq={isGlidingIn && lastMove ? lastMove.from : null}
              reduceMotion={reduceMotion}
              castShadow={castShadow}
              onSelect={handleInteract}
            />
          );
        })}
      </group>
    </>
  );
}

class Chess3DErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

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
  const [resetTick, setResetTick] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [webglReady, setWebglReady] = useState<boolean | null>(null);
  const { reduced } = usePortfolioMotion();
  const gpuProfile = useMemo(() => getGpuProfile(), []);

  useEffect(() => {
    const cap = detectWebGLCapability();
    setWebglReady(cap.supported);
  }, []);

  const handleFirstFrame = useCallback(() => {
    setSceneReady(true);
  }, []);

  const fallbackView = (
    <div
      role="region"
      aria-label="3D chessboard fallback"
      className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-xl border border-white/[0.08] bg-[#07070B] p-6 text-center"
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
        3D WebGL Unavailable
      </p>
      <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
        Hardware WebGL is disabled in this browser environment. Switch back to the 2D board to continue playing seamlessly.
      </p>
      <button
        type="button"
        onClick={onFallbackTo2D}
        className="btn-champagne inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/40 bg-primary/14 px-4 py-2 text-xs font-medium text-primary hover:bg-primary/22 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
      >
        Switch to 2D Board
      </button>
    </div>
  );

  return (
    <div
      role="region"
      aria-label="Interactive 3D Staunton chessboard"
      data-scene-ready={sceneReady ? "true" : "false"}
      data-camera-preset={preset}
      className="relative aspect-square w-full overflow-hidden rounded-xl border border-white/[0.1] bg-[#07070B] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
    >
      {webglReady === false ? (
        fallbackView
      ) : webglReady === true ? (
        <Chess3DErrorBoundary fallback={fallbackView}>
          <Canvas
            shadows={!gpuProfile.isSoftware}
            dpr={[1, Math.min(gpuProfile.maxDpr, 2)]}
            frameloop="demand"
            camera={{ position: [3.4, 6.6, 8.2], fov: 40, near: 0.2, far: 60 }}
            gl={{
              antialias: gpuProfile.antialias,
              alpha: false,
              powerPreference: "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
            }}
            onCreated={({ gl }) => {
              gl.setPixelRatio(
                gpuProfile.isSoftware
                  ? 1
                  : Math.min(Math.max(1, window.devicePixelRatio || 1), gpuProfile.maxDpr, 2),
              );
            }}
          >
            <ChessScene
              board={board}
              selected={selected}
              legalTargets={legalTargets}
              lastMove={lastMove}
              hintSquare={hintSquare}
              checkedKingSq={checkedKingSq}
              flipped={flipped}
              preset={preset}
              resetTick={resetTick}
              profile={gpuProfile}
              reduceMotion={reduced}
              onSquareSelect={onSquareSelect}
              onFirstFrame={handleFirstFrame}
            />
          </Canvas>
        </Chess3DErrorBoundary>
      ) : (
        <div className="flex h-full w-full items-center justify-center font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
          Initializing 3D Staunton Stage…
        </div>
      )}

      {/* Collapsible Floating Camera Preset & Orbit Control Bar */}
      <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 flex flex-col items-center gap-1.5">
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
              onClick={() => setResetTick((t) => t + 1)}
              className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:size-7"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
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

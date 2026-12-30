import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type ChapterMoodKey = "champagne" | "platinum" | "bronze" | "copper";

export interface MoodPalette {
  primary: THREE.Color;
  secondary: THREE.Color;
  highlight: THREE.Color;
}

export const CHAPTER_MOOD_PALETTES: Record<ChapterMoodKey, MoodPalette> = {
  champagne: {
    primary: new THREE.Color("#E2C07D"),
    secondary: new THREE.Color("#B59460"),
    highlight: new THREE.Color("#FAFAFA"),
  },
  platinum: {
    primary: new THREE.Color("#D5DCE6"),
    secondary: new THREE.Color("#8D99AE"),
    highlight: new THREE.Color("#FFFFFF"),
  },
  bronze: {
    primary: new THREE.Color("#D4A359"),
    secondary: new THREE.Color("#8E6230"),
    highlight: new THREE.Color("#F7E3B8"),
  },
  copper: {
    primary: new THREE.Color("#DF9D78"),
    secondary: new THREE.Color("#9A5638"),
    highlight: new THREE.Color("#FCE8DC"),
  },
};

/** Cyan-obsidian architectural accent & X-Ray telemetry mood palette. */
export const CYAN_OBSIDIAN_PALETTE: Readonly<MoodPalette> & { obsidian: THREE.Color } = {
  primary: new THREE.Color("#67E8F9"),
  secondary: new THREE.Color("#0E5E72"),
  highlight: new THREE.Color("#ECFEFF"),
  obsidian: new THREE.Color("#05090E"),
};

/** Resolves CSS chapter mood attribute including cyan-obsidian without altering ChapterMoodKey. */
export function resolveChapterMoodPalette(moodKey: string | undefined): MoodPalette {
  if (moodKey === "cyan-obsidian" || moodKey === "cyan") {
    return CYAN_OBSIDIAN_PALETTE;
  }
  if (moodKey && moodKey in CHAPTER_MOOD_PALETTES) {
    return CHAPTER_MOOD_PALETTES[moodKey as ChapterMoodKey];
  }
  return CHAPTER_MOOD_PALETTES.champagne;
}

export type Input = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  yaw: number;
  pitch: number;
  velocity: number;
  dragging: boolean;
  shock: number;
  shockX: number;
  shockY: number;
  activeUntil: number;
};

/**
 * Mutable per-frame state shared across the single-canvas 3D stage layers
 * (TerrainMapLayer -> WarpTunnelLayer -> AtmosphereEngineLayer + ChapterWorldGroups + VelocityPostFx)
 * with zero React re-renders and zero per-frame allocations.
 */
export type WorldRuntimeState = {
  time: number;
  scrollProgress: number;
  scrollVel: number;
  absScrollVel: number;
  smoothPointer: THREE.Vector2;
  smoothVel: THREE.Vector2;
  smoothSpeed: number;
  shock: number;
  shockX: number;
  shockY: number;
  aspectScale: number;
  moodPrimary: THREE.Color;
  moodSecondary: THREE.Color;
  moodHighlight: THREE.Color;
  /** Smoothly damped X-Ray telemetry blend [0..1]. */
  xrayBlend: number;
  /** Active chapter index [0..7] matching sceneState.activeChapter. */
  activeChapterIndex: number;
  /** Active Section 06 leadership index [0..3] matching sceneState.activeLeadershipIndex. */
  activeLeadershipIndex: number;
};

let colorProbeCtx: CanvasRenderingContext2D | null | undefined;

// CSS color conversion handles modern color spaces; Three receives the exact computed sRGB color.
export function tokenColor(token: string, fallbackHex = "#E2C07D"): THREE.Color {
  if (typeof document === "undefined") return new THREE.Color(fallbackHex);
  const raw = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  if (!raw) return new THREE.Color(fallbackHex);
  if (colorProbeCtx === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    colorProbeCtx = canvas.getContext("2d", { willReadFrequently: true });
  }
  const context = colorProbeCtx;
  if (!context) return new THREE.Color(fallbackHex);
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = raw;
  context.fillRect(0, 0, 1, 1);
  const data = context.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(
    (data[0] ?? 0) / 255,
    (data[1] ?? 0) / 255,
    (data[2] ?? 0) / 255,
    THREE.SRGBColorSpace,
  );
}

/** Fires `onReady` once after this stage has drawn its first WebGL frame. */
export function StageReadyBeacon({ onReady }: { onReady?: (() => void) | undefined }) {
  const fired = useRef(false);
  useFrame(() => {
    if (fired.current) return;
    fired.current = true;
    requestAnimationFrame(() => {
      onReady?.();
    });
  });
  return null;
}

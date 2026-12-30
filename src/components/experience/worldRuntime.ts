import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type ChapterMoodKey = "champagne" | "platinum" | "bronze" | "copper";

export interface MoodPalette {
  primary: THREE.Color;
  secondary: THREE.Color;
  highlight: THREE.Color;
}

export interface SemanticThemeTokens {
  voidColor: THREE.Color;
  surface: THREE.Color;
  champagne: THREE.Color;
  champagneSoft: THREE.Color;
  smokedBronze: THREE.Color;
  alabaster: THREE.Color;
  platinum: THREE.Color;
  copper: THREE.Color;
  cyan: THREE.Color;
  cyanEdge: THREE.Color;
}

const DEFAULT_TOKEN_HEX = {
  background: "#050507",
  surface: "#0A0A0E",
  champagne: "#E2C07D",
  champagneSoft: "#F2DDB1",
  smokedBronze: "#A88754",
  alabaster: "#F6F4EF",
  platinum: "#D8DFE8",
  copper: "#C98E6C",
  xrayCyan: "#67E8F9",
  xrayEdge: "#38BDF8",
  cyanObsidian: "#05090E",
  cyanSecondary: "#0E5E72",
  cyanHighlight: "#ECFEFF",
  bronzeSecondary: "#7A552B",
  platinumSecondary: "#8D99AE",
  copperSecondary: "#8F4F35",
} as const;

let colorProbeCtx: CanvasRenderingContext2D | null | undefined;
const cachedTokenColors = new Map<string, THREE.Color>();
let cachedThemeTokens: SemanticThemeTokens | null = null;
let cachedMoodPalettes: Record<ChapterMoodKey, MoodPalette> | null = null;
let cachedCyanPalette: (Readonly<MoodPalette> & { obsidian: THREE.Color }) | null = null;

/** Invalidates cached client CSS token reads (called only if stylesheet/theme tokens change). */
export function invalidateTokenCache(): void {
  cachedTokenColors.clear();
  cachedThemeTokens = null;
  cachedMoodPalettes = null;
  cachedCyanPalette = null;
}

// CSS color conversion handles modern color spaces; Three receives exact linear RGB converted from sRGB.
export function tokenColor(token: string, fallbackHex: string = DEFAULT_TOKEN_HEX.champagne): THREE.Color {
  if (typeof document === "undefined") return new THREE.Color(fallbackHex);
  const cacheKey = `${token}|${fallbackHex}`;
  const hit = cachedTokenColors.get(cacheKey);
  if (hit) return hit.clone();

  const raw = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const parsed = new THREE.Color(fallbackHex);

  if (raw) {
    if (colorProbeCtx === undefined) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      colorProbeCtx = canvas.getContext("2d", { willReadFrequently: true });
    }
    const context = colorProbeCtx;
    if (context) {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = raw;
      context.fillRect(0, 0, 1, 1);
      const data = context.getImageData(0, 0, 1, 1).data;
      parsed.setRGB(
        (data[0] ?? 0) / 255,
        (data[1] ?? 0) / 255,
        (data[2] ?? 0) / 255,
        THREE.SRGBColorSpace,
      );
    }
  }

  cachedTokenColors.set(cacheKey, parsed);
  return parsed.clone();
}

/** Resolves global semantic CSS tokens once per client session into linear Three.js colors. */
export function resolveThemeTokens(): SemanticThemeTokens {
  if (typeof document === "undefined") {
    return {
      voidColor: new THREE.Color(DEFAULT_TOKEN_HEX.background),
      surface: new THREE.Color(DEFAULT_TOKEN_HEX.surface),
      champagne: new THREE.Color(DEFAULT_TOKEN_HEX.champagne),
      champagneSoft: new THREE.Color(DEFAULT_TOKEN_HEX.champagneSoft),
      smokedBronze: new THREE.Color(DEFAULT_TOKEN_HEX.smokedBronze),
      alabaster: new THREE.Color(DEFAULT_TOKEN_HEX.alabaster),
      platinum: new THREE.Color(DEFAULT_TOKEN_HEX.platinum),
      copper: new THREE.Color(DEFAULT_TOKEN_HEX.copper),
      cyan: new THREE.Color(DEFAULT_TOKEN_HEX.xrayCyan),
      cyanEdge: new THREE.Color(DEFAULT_TOKEN_HEX.xrayEdge),
    };
  }
  if (cachedThemeTokens) return cachedThemeTokens;

  cachedThemeTokens = {
    voidColor: tokenColor("--obsidian-void", DEFAULT_TOKEN_HEX.background),
    surface: tokenColor("--obsidian-plate", DEFAULT_TOKEN_HEX.surface),
    champagne: tokenColor("--champagne", DEFAULT_TOKEN_HEX.champagne),
    champagneSoft: tokenColor("--champagne-soft", DEFAULT_TOKEN_HEX.champagneSoft),
    smokedBronze: tokenColor("--smoked-bronze", DEFAULT_TOKEN_HEX.smokedBronze),
    alabaster: tokenColor("--alabaster", DEFAULT_TOKEN_HEX.alabaster),
    platinum: tokenColor("--platinum", DEFAULT_TOKEN_HEX.platinum),
    copper: tokenColor("--copper", DEFAULT_TOKEN_HEX.copper),
    cyan: tokenColor("--xray-cyan", DEFAULT_TOKEN_HEX.xrayCyan),
    cyanEdge: tokenColor("--xray-edge", DEFAULT_TOKEN_HEX.xrayEdge),
  };
  return cachedThemeTokens;
}

export const CHAPTER_MOOD_PALETTES: Record<ChapterMoodKey, MoodPalette> = {
  champagne: {
    primary: new THREE.Color(DEFAULT_TOKEN_HEX.champagne),
    secondary: new THREE.Color(DEFAULT_TOKEN_HEX.smokedBronze),
    highlight: new THREE.Color(DEFAULT_TOKEN_HEX.alabaster),
  },
  platinum: {
    primary: new THREE.Color(DEFAULT_TOKEN_HEX.platinum),
    secondary: new THREE.Color(DEFAULT_TOKEN_HEX.platinumSecondary),
    highlight: new THREE.Color(DEFAULT_TOKEN_HEX.alabaster),
  },
  bronze: {
    primary: new THREE.Color(DEFAULT_TOKEN_HEX.smokedBronze),
    secondary: new THREE.Color(DEFAULT_TOKEN_HEX.bronzeSecondary),
    highlight: new THREE.Color(DEFAULT_TOKEN_HEX.champagneSoft),
  },
  copper: {
    primary: new THREE.Color(DEFAULT_TOKEN_HEX.copper),
    secondary: new THREE.Color(DEFAULT_TOKEN_HEX.copperSecondary),
    highlight: new THREE.Color(DEFAULT_TOKEN_HEX.champagneSoft),
  },
};

/** Cyan-obsidian architectural accent & X-Ray telemetry mood palette. */
export const CYAN_OBSIDIAN_PALETTE: Readonly<MoodPalette> & { obsidian: THREE.Color } = {
  primary: new THREE.Color(DEFAULT_TOKEN_HEX.xrayCyan),
  secondary: new THREE.Color(DEFAULT_TOKEN_HEX.cyanSecondary),
  highlight: new THREE.Color(DEFAULT_TOKEN_HEX.cyanHighlight),
  obsidian: new THREE.Color(DEFAULT_TOKEN_HEX.cyanObsidian),
};

function getClientMoodPalettes(): Record<ChapterMoodKey, MoodPalette> {
  if (typeof document === "undefined") return CHAPTER_MOOD_PALETTES;
  if (cachedMoodPalettes) return cachedMoodPalettes;

  const tokens = resolveThemeTokens();
  cachedMoodPalettes = {
    champagne: {
      primary: tokens.champagne.clone(),
      secondary: tokens.smokedBronze.clone(),
      highlight: tokens.alabaster.clone(),
    },
    platinum: {
      primary: tokens.platinum.clone(),
      secondary: tokens.platinum.clone().multiplyScalar(0.58),
      highlight: tokens.alabaster.clone(),
    },
    bronze: {
      primary: tokens.smokedBronze.clone().lerp(tokens.champagne, 0.35),
      secondary: tokens.smokedBronze.clone().multiplyScalar(0.62),
      highlight: tokens.champagneSoft.clone(),
    },
    copper: {
      primary: tokens.copper.clone(),
      secondary: tokens.copper.clone().multiplyScalar(0.58),
      highlight: tokens.champagneSoft.clone(),
    },
  };
  return cachedMoodPalettes;
}

export function resolveCyanObsidianPalette(): Readonly<MoodPalette> & { obsidian: THREE.Color } {
  if (typeof document === "undefined") return CYAN_OBSIDIAN_PALETTE;
  if (cachedCyanPalette) return cachedCyanPalette;

  const tokens = resolveThemeTokens();
  cachedCyanPalette = {
    primary: tokens.cyan.clone(),
    secondary: tokens.cyanEdge.clone().multiplyScalar(0.45),
    highlight: tokens.cyan.clone().lerp(tokens.alabaster, 0.68),
    obsidian: tokens.voidColor.clone().lerp(tokens.cyanEdge, 0.04),
  };
  return cachedCyanPalette;
}

/** Resolves CSS chapter mood attribute including cyan-obsidian without altering ChapterMoodKey. */
export function resolveChapterMoodPalette(moodKey: string | undefined): MoodPalette {
  if (moodKey === "cyan-obsidian" || moodKey === "cyan") {
    return resolveCyanObsidianPalette();
  }
  const palettes = getClientMoodPalettes();
  if (moodKey && moodKey in palettes) {
    return palettes[moodKey as ChapterMoodKey];
  }
  return palettes.champagne;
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
 * (MonogramSculpture + TerrainMapLayer -> WarpTunnelLayer -> AtmosphereEngineLayer + ChapterWorldGroups + VelocityPostFx)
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
  voidColor: THREE.Color;
  surfaceColor: THREE.Color;
  champagneSoft: THREE.Color;
  platinum: THREE.Color;
  cyan: THREE.Color;
  cyanEdge: THREE.Color;
  /** Smoothly damped X-Ray telemetry blend [0..1]. */
  xrayBlend: number;
  /** Active chapter index [0..7] matching sceneState.activeChapter. */
  activeChapterIndex: number;
  /** Active Section 06 leadership index [0..3] matching sceneState.activeLeadershipIndex. */
  activeLeadershipIndex: number;
};

export function createInitialRuntimeState(
  xrayMode: boolean,
  activeChapterIndex: number,
  activeLeadershipIndex: number,
): WorldRuntimeState {
  // Always construct with safe linear defaults; client tokens hydrate in useEffect on mount.
  return {
    time: 0,
    scrollProgress: 0,
    scrollVel: 0,
    absScrollVel: 0,
    smoothPointer: new THREE.Vector2(0, 0),
    smoothVel: new THREE.Vector2(0, 0),
    smoothSpeed: 0,
    shock: 0,
    shockX: 0,
    shockY: -0.06,
    aspectScale: 1,
    moodPrimary: new THREE.Color(DEFAULT_TOKEN_HEX.champagne),
    moodSecondary: new THREE.Color(DEFAULT_TOKEN_HEX.smokedBronze),
    moodHighlight: new THREE.Color(DEFAULT_TOKEN_HEX.alabaster),
    voidColor: new THREE.Color(DEFAULT_TOKEN_HEX.background),
    surfaceColor: new THREE.Color(DEFAULT_TOKEN_HEX.surface),
    champagneSoft: new THREE.Color(DEFAULT_TOKEN_HEX.champagneSoft),
    platinum: new THREE.Color(DEFAULT_TOKEN_HEX.platinum),
    cyan: new THREE.Color(DEFAULT_TOKEN_HEX.xrayCyan),
    cyanEdge: new THREE.Color(DEFAULT_TOKEN_HEX.xrayEdge),
    xrayBlend: xrayMode ? 1 : 0,
    activeChapterIndex,
    activeLeadershipIndex,
  };
}

/** Hydrates mutable runtime color slots from resolved client CSS custom properties. */
export function syncRuntimeThemeTokens(state: WorldRuntimeState): SemanticThemeTokens {
  invalidateTokenCache();
  const tokens = resolveThemeTokens();
  state.voidColor.copy(tokens.voidColor);
  state.surfaceColor.copy(tokens.surface);
  state.champagneSoft.copy(tokens.champagneSoft);
  state.platinum.copy(tokens.platinum);
  state.cyan.copy(tokens.cyan);
  state.cyanEdge.copy(tokens.cyanEdge);
  const initialMood =
    typeof document !== "undefined"
      ? resolveChapterMoodPalette(document.documentElement.dataset["chapterMood"])
      : CHAPTER_MOOD_PALETTES.champagne;
  state.moodPrimary.copy(initialMood.primary);
  state.moodSecondary.copy(initialMood.secondary);
  state.moodHighlight.copy(initialMood.highlight);
  return tokens;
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

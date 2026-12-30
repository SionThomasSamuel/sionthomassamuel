export type ChapterId =
  | "home"
  | "about"
  | "achievements"
  | "olympiads"
  | "chess"
  | "leadership"
  | "beyond"
  | "projects";

export const CHAPTER_IDS: readonly ChapterId[] = [
  "home",
  "about",
  "achievements",
  "olympiads",
  "chess",
  "leadership",
  "beyond",
  "projects",
] as const;

export const CHAPTER_INDEX_MAP: Record<ChapterId, number> = {
  home: 0,
  about: 1,
  achievements: 2,
  olympiads: 3,
  chess: 4,
  leadership: 5,
  beyond: 6,
  projects: 7,
};

export interface SceneState {
  /** Damped global scroll progress [0..1]. */
  scrollProgress: number;
  /** Signed damped scroll velocity [-1.8..1.8]. */
  scrollVelocity: number;
  /** Active chapter id ("home".."projects"). */
  activeChapter: ChapterId;
  /** Hidden easter-egg X-Ray CAD wireframe telemetry mode (toggled via X key or ⌘K). */
  xrayMode: boolean;
  /** Procedural Web Audio SFX toggle state (mirrors soundEngine). */
  sfxEnabled: boolean;
  /** Active Section 06 leadership cube / dossier card index [0..3]. */
  activeLeadershipIndex: number;
}

export type SceneEventKey =
  | "activeChapter"
  | "xrayMode"
  | "sfxEnabled"
  | "activeLeadershipIndex";

export type SceneStateListener = (
  snapshot: Readonly<SceneState>,
  changedKey: SceneEventKey,
) => void;

export const sceneState: SceneState = {
  scrollProgress: 0,
  scrollVelocity: 0,
  activeChapter: "home",
  xrayMode: false,
  sfxEnabled: true,
  activeLeadershipIndex: 0,
};

const listeners = new Set<SceneStateListener>();

export function isChapterId(value: string): value is ChapterId {
  return value in CHAPTER_INDEX_MAP;
}

export function getSceneState(): Readonly<SceneState> {
  return sceneState;
}

function emit(changedKey: SceneEventKey): void {
  listeners.forEach((listener) => listener(sceneState, changedKey));
}

/** High-frequency mutable update for rAF loops (zero listener churn, zero React re-renders). */
export function writeSceneMotion(scrollProgress: number, scrollVelocity: number): void {
  sceneState.scrollProgress = Number.isFinite(scrollProgress)
    ? Math.max(0, Math.min(1, scrollProgress))
    : sceneState.scrollProgress;
  sceneState.scrollVelocity = Number.isFinite(scrollVelocity)
    ? Math.max(-1.8, Math.min(1.8, scrollVelocity))
    : sceneState.scrollVelocity;
}

/** Discrete state update that notifies subscribers only when a value actually changes. */
export function updateSceneState(
  patch: Partial<Pick<SceneState, SceneEventKey>>,
): void {
  if (patch.activeChapter !== undefined && patch.activeChapter !== sceneState.activeChapter) {
    sceneState.activeChapter = patch.activeChapter;
    emit("activeChapter");
  }
  if (patch.xrayMode !== undefined && patch.xrayMode !== sceneState.xrayMode) {
    sceneState.xrayMode = patch.xrayMode;
    if (typeof document !== "undefined") {
      document.documentElement.dataset["xray"] = patch.xrayMode ? "true" : "false";
    }
    emit("xrayMode");
  }
  if (patch.sfxEnabled !== undefined && patch.sfxEnabled !== sceneState.sfxEnabled) {
    sceneState.sfxEnabled = patch.sfxEnabled;
    emit("sfxEnabled");
  }
  if (
    patch.activeLeadershipIndex !== undefined &&
    patch.activeLeadershipIndex !== sceneState.activeLeadershipIndex
  ) {
    const clamped = Math.max(0, Math.min(3, Math.trunc(patch.activeLeadershipIndex)));
    if (clamped !== sceneState.activeLeadershipIndex) {
      sceneState.activeLeadershipIndex = clamped;
      emit("activeLeadershipIndex");
    }
  }
}

export function toggleXrayMode(): boolean {
  const next = !sceneState.xrayMode;
  updateSceneState({ xrayMode: next });
  return next;
}

export function subscribeSceneState(listener: SceneStateListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

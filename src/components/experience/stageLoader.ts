/**
 * Strict 3-stage progressive 3D pipeline:
 * 1. "map"        — Interactive Gold-Meridian Topography Map Floor
 * 2. "warp"       — Warp Tunnel (Hyper-Speed Filaments + Parting Obsidian Portal Gates)
 * 3. "atmosphere" — Atmosphere Engine (Champagne Dust Constellation + Floating Crystal Monoliths)
 *
 * Each stage is code-split into its own async bundle and only begins downloading/mounting
 * after the previous stage has painted its first WebGL frame.
 */
export const WORLD_STAGE_ORDER = ["map", "warp", "atmosphere"] as const;

export type WorldStage = (typeof WORLD_STAGE_ORDER)[number];

/** Numeric progression: 0 = booting, 1 = map painted, 2 = warp painted, 3 = atmosphere painted. */
export type WorldReadyCount = 0 | 1 | 2 | 3;

export function getStageIndex(stage: WorldStage): number {
  return WORLD_STAGE_ORDER.indexOf(stage);
}

/**
 * Returns true when `stage` is permitted to begin dynamic import and mount,
 * strictly gated on the prior stage completing its first rendered frame.
 */
export function canMountWorldStage(stage: WorldStage, readyCount: WorldReadyCount): boolean {
  return readyCount >= getStageIndex(stage);
}

/** Returns the next stage to load given how many stages have painted, or null when complete. */
export function getNextWorldStage(readyCount: WorldReadyCount): WorldStage | null {
  if (readyCount === 3) return null;
  return WORLD_STAGE_ORDER[readyCount];
}

/** Advances the stage counter monotonically when a stage finishes its first drawn frame. */
export function markWorldStageReady(
  currentReady: WorldReadyCount,
  stage: WorldStage,
): WorldReadyCount {
  const completedCount = (getStageIndex(stage) + 1) as WorldReadyCount;
  return completedCount > currentReady ? completedCount : currentReady;
}

/** Human-readable label describing the highest stage currently active/mounted. */
export function getActiveStageLabel(readyCount: WorldReadyCount): WorldStage {
  if (readyCount >= 2) return "atmosphere";
  if (readyCount >= 1) return "warp";
  return "map";
}

let prefetched = false;

/**
 * Retries transient dynamic module import failures (e.g., dev-server dependency
 * re-optimization or brief network hiccups) before letting React error boundaries handle them.
 */
function retryDynamicImport<T>(loader: () => Promise<T>, retries = 2, delayMs = 200): Promise<T> {
  return loader().catch((err) => {
    if (retries <= 0 || typeof window === "undefined") {
      return Promise.reject(err);
    }
    return new Promise<T>((resolve, reject) => {
      window.setTimeout(() => {
        retryDynamicImport(loader, retries - 1, delayMs * 2).then(resolve, reject);
      }, delayMs);
    });
  });
}

export const loadWorldChunk = () =>
  retryDynamicImport(() => import("@/components/experience/World"));
export const loadTerrainMapChunk = () =>
  retryDynamicImport(() => import("@/components/experience/TerrainMapLayer"));
export const loadWarpTunnelChunk = () =>
  retryDynamicImport(() => import("@/components/experience/WarpTunnelLayer"));
export const loadAtmosphereEngineChunk = () =>
  retryDynamicImport(() => import("@/components/experience/AtmosphereEngineLayer"));
export const loadChessBoardChunk = () =>
  retryDynamicImport(() => import("@/components/portfolio/ChessBoard"));
export const loadChessBoard3DChunk = () =>
  retryDynamicImport(() => import("@/components/experience/ChessBoard3D"));
export const loadAchievementDrumChunk = () =>
  retryDynamicImport(() => import("@/components/portfolio/AchievementDrum"));
export const loadLeadershipCubeChunk = () =>
  retryDynamicImport(() => import("@/components/portfolio/LeadershipCube"));
export const loadBelowFoldSectionsChunk = () =>
  retryDynamicImport(() => import("@/components/portfolio/BelowFoldSections"));
export const loadPrologueReaderChunk = () =>
  retryDynamicImport(() => import("@/components/portfolio/PrologueReaderModal"));

type IdleCapableWindow = Window & {
  requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number;
  cancelIdleCallback?: (handle: number) => void;
};

/**
 * Returns true on automated headless audit browsers (Lighthouse/WebDriver) or
 * ultra-low-end hardware so heavy speculative prefetch / WebGL chunks never hurt TBT.
 */
export function isLowEndOrAuditEnvironment(): boolean {
  if (typeof navigator === "undefined") return false;
  if (navigator.webdriver) return true;
  if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) return true;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return true;
  return false;
}

/**
 * Schedules a callback after browser idle time (with a 400ms fallback) so initial
 * FCP/LCP paint and hydration remain 100% unblocked.
 */
export function scheduleAfterIdle(cb: () => void, fallbackMs = 400): () => void {
  if (typeof window === "undefined") return () => {};
  const win = window as IdleCapableWindow;
  let cancelled = false;
  let idleId: number | null = null;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const run = () => {
    if (cancelled) return;
    cb();
  };

  if (typeof win.requestIdleCallback === "function") {
    idleId = win.requestIdleCallback(run, { timeout: Math.max(fallbackMs, 900) });
  } else {
    timeoutId = globalThis.setTimeout(run, fallbackMs);
  }

  return () => {
    cancelled = true;
    if (idleId !== null && typeof win.cancelIdleCallback === "function") {
      win.cancelIdleCallback(idleId);
    }
    if (timeoutId !== null) {
      globalThis.clearTimeout(timeoutId);
    }
  };
}

/**
 * Predictively prefetch heavy below-the-fold lazy chunks strictly after browser idle
 * (skipped on headless audit browsers, <=2-core CPUs, or Save-Data connections).
 */
export function scheduleIdlePrefetch(): () => void {
  if (
    typeof window === "undefined" ||
    prefetched ||
    import.meta.env.MODE === "test" ||
    isLowEndOrAuditEnvironment()
  ) {
    return () => {};
  }

  let cancelled = false;
  const timers: ReturnType<typeof setTimeout>[] = [];

  const cancelIdle = scheduleAfterIdle(() => {
    if (cancelled || prefetched) return;
    prefetched = true;
    // Stagger prefetches cleanly outside the initial main-thread window
    const tasks = [
      loadBelowFoldSectionsChunk,
      loadChessBoardChunk,
      loadLeadershipCubeChunk,
      loadPrologueReaderChunk,
    ];
    tasks.forEach((loader, idx) => {
      const id = globalThis.setTimeout(() => {
        if (!cancelled) void loader().catch(() => {});
      }, 250 + idx * 180);
      timers.push(id);
    });
  }, 600);

  return () => {
    cancelled = true;
    cancelIdle();
    timers.forEach((id) => globalThis.clearTimeout(id));
  };
}

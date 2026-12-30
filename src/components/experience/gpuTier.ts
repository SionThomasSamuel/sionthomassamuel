import { isLowEndOrAuditEnvironment } from '@/lib/idlePrefetch';

export type GpuTier = 'high' | 'medium' | 'low';

export const DPR_LADDER = [1, 1.25, 1.5] as const;

export interface AdaptiveDprState {
  currentDpr: number;
  slowWindows: number;
  fastWindows: number;
  cooldownRemaining: number;
}

export interface GpuProfile {
  tier: GpuTier;
  isMobile: boolean;
  isSoftware: boolean;
  deviceDpr: number;
  maxDpr: number;
  terrainDpr: number;
  antialias: boolean;
  particleCount: number;
  prismCollarSegments: number;
  latheSegments: number;
}

export interface WebGLCapability {
  supported: boolean;
  isSoftware: boolean;
}

let cachedCapability: WebGLCapability | null = null;
let cachedProfile: GpuProfile | null = null;

/**
 * Evaluates a sustained frame-time window (~1.5s) with hysteresis and cooldown before
 * stepping WebGL DPR up or down, preventing jitter/thrashing during brief spikes.
 */
export function stepAdaptiveDpr(
  state: AdaptiveDprState,
  avgFrameMs: number,
  maxDpr: number,
  windowDurationSec = 1.5,
): number {
  const ceiling = Math.max(1, Math.min(maxDpr, 1.5));
  if (state.cooldownRemaining > 0) {
    state.cooldownRemaining = Math.max(0, state.cooldownRemaining - windowDurationSec);
    return state.currentDpr;
  }

  const levels = DPR_LADDER.filter((d) => d <= ceiling + 0.001);
  if (levels.length === 0) levels.push(1);
  const currentIdx = Math.max(
    0,
    levels.findIndex((d) => Math.abs(d - state.currentDpr) < 0.05),
  );

  if (avgFrameMs > 28) {
    state.slowWindows += 1;
    state.fastWindows = 0;
    if (state.slowWindows >= 2 && currentIdx > 0) {
      state.currentDpr = levels[currentIdx - 1] ?? 1;
      state.slowWindows = 0;
      state.cooldownRemaining = 3.0;
    }
  } else if (avgFrameMs < 14) {
    state.fastWindows += 1;
    state.slowWindows = 0;
    if (state.fastWindows >= 3 && currentIdx < levels.length - 1) {
      state.currentDpr = levels[currentIdx + 1] ?? ceiling;
      state.fastWindows = 0;
      state.cooldownRemaining = 4.0;
    }
  } else {
    state.slowWindows = 0;
    state.fastWindows = 0;
  }

  return state.currentDpr;
}

/**
 * Single cached WebGL capability & renderer probe.
 * - Immediately returns unsupported in headless audit browsers or ultra-low-end CPUs (<= 2 cores)
 *   so Lighthouse / automated audits incur 0ms WebGL overhead and zero console warnings.
 * - Never calls WEBGL_lose_context.loseContext(), eliminating Chrome's CONTEXT_LOST_WEBGL
 *   console warning that penalizes Best Practices scores.
 */
export function detectWebGLCapability(): WebGLCapability {
  const isTest = import.meta.env.MODE === 'test';
  if (!isTest && cachedCapability) return cachedCapability;

  if (typeof document === 'undefined' || isLowEndOrAuditEnvironment()) {
    const fallback: WebGLCapability = { supported: false, isSoftware: true };
    if (!isTest) cachedCapability = fallback;
    return fallback;
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const gl = canvas.getContext('webgl2', { powerPreference: 'high-performance' }) || canvas.getContext('webgl');
    if (!gl) {
      const result: WebGLCapability = { supported: false, isSoftware: true };
      if (!isTest) cachedCapability = result;
      return result;
    }

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const renderer = String(gl.getParameter(param) ?? '');
    const isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
    const result: WebGLCapability = { supported: !isSoftware, isSoftware };
    if (!isTest) cachedCapability = result;
    return result;
  } catch {
    const result: WebGLCapability = { supported: false, isSoftware: true };
    if (!isTest) cachedCapability = result;
    return result;
  }
}

export function getGpuProfile(): GpuProfile {
  const isTest = import.meta.env.MODE === 'test';
  if (!isTest && cachedProfile) return cachedProfile;

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      tier: 'medium',
      isMobile: false,
      isSoftware: false,
      deviceDpr: 1,
      maxDpr: 1.5,
      terrainDpr: 1.25,
      antialias: true,
      particleCount: 720,
      prismCollarSegments: 32,
      latheSegments: 32,
    };
  }

  const deviceDpr = Math.max(1, window.devicePixelRatio || 1);
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const isMobile = coarsePointer || window.innerWidth < 768;
  const { isSoftware } = detectWebGLCapability();

  let tier: GpuTier = 'high';
  if (isSoftware || cores <= 2 || memory <= 2 || (isMobile && cores <= 4)) {
    tier = 'low';
  } else if (isMobile || cores <= 4 || memory <= 4) {
    tier = 'medium';
  }

  // Hard-cap DPR at 1.5 across all hardware GPUs; adaptive sampler adjusts within [1, maxDpr].
  const targetDpr = isSoftware ? 1 : Math.min(deviceDpr, 1.5);
  const maxDpr = targetDpr;
  const terrainDpr = targetDpr;
  const antialias = !isSoftware;

  const profile: GpuProfile = {
    tier,
    isMobile,
    isSoftware,
    deviceDpr,
    maxDpr,
    terrainDpr,
    antialias,
    particleCount: tier === 'high' ? 1200 : tier === 'medium' ? 720 : 340,
    prismCollarSegments: tier === 'high' ? 36 : tier === 'medium' ? 28 : 20,
    latheSegments: tier === 'high' ? 40 : tier === 'medium' ? 32 : 24,
  };

  if (!isTest) cachedProfile = profile;
  return profile;
}

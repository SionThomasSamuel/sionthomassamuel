import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  loadAtmosphereEngineChunk,
  loadTerrainMapChunk,
  loadWarpTunnelChunk,
  scheduleAfterIdle,
} from "@/lib/idlePrefetch";
import { scrollPhysics } from "@/lib/scrollPhysics";
import { CHAPTER_INDEX_MAP, sceneState, subscribeSceneState } from "@/types/sceneState";
import ChapterWorldGroups from "./ChapterWorldGroups";
import {
  getGpuProfile,
  stepAdaptiveDpr,
  type AdaptiveDprState,
  type GpuProfile,
} from "./gpuTier";
import MonogramSculpture from "./MonogramSculpture";
import { damp } from "./motion";
import { usePortfolioMotion } from "./MotionProvider";
import {
  canMountWorldStage,
  getActiveStageLabel,
  markWorldStageReady,
  type WorldReadyCount,
} from "./stageLoader";
import VelocityPostFx, { type ResonancePulseState } from "./VelocityPostFx";
import {
  createInitialRuntimeState,
  resolveChapterMoodPalette,
  resolveCyanObsidianPalette,
  syncRuntimeThemeTokens,
  type Input,
  type WorldRuntimeState,
} from "./worldRuntime";

const LazyTerrainMapLayer = lazy(loadTerrainMapChunk);
const LazyWarpTunnelLayer = lazy(loadWarpTunnelChunk);
const LazyAtmosphereEngineLayer = lazy(loadAtmosphereEngineChunk);

// Pre-allocated module-scope math helpers (zero GC pressure inside useFrame)
const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _targetPrimary = new THREE.Color();
const _targetSecondary = new THREE.Color();
const _targetHighlight = new THREE.Color();

export type Mode = "terrain" | "monogram" | "king" | "medals";

function useActivity(ref: React.RefObject<HTMLDivElement | null>, alwaysVisible = false) {
  const [active, setActive] = useState(true);
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const update = () => {
      setReduce(query.matches);
      setActive((alwaysVisible || visible) && !document.hidden);
    };
    const observer = !alwaysVisible
      ? new IntersectionObserver(
          ([entry]) => {
            visible = Boolean(entry?.isIntersecting);
            update();
          },
          { rootMargin: "120px 0px" },
        )
      : null;
    if (observer && ref.current) observer.observe(ref.current);
    query.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      query.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [ref, alwaysVisible]);
  return { active, reduce };
}

function InvalidateBridge({
  onBind,
  active,
}: {
  onBind: (fn: () => void) => void;
  active: boolean;
}) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    onBind(invalidate);
  }, [invalidate, onBind]);
  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);
  return null;
}

/**
 * Isolates individual lazily-loaded 3D stage layers so a transient chunk failure
 * degrades gracefully without crashing the entire <Canvas> tree.
 */
class StageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Sustained-interval adaptive DPR controller.
 * Samples rolling frame deltas across 1.5s windows (ignoring warmup and hidden-tab spikes)
 * and steps pixel ratio smoothly within [1, cappedMaxDpr] using hysteresis & cooldown.
 */
function AdaptiveDprSampler({
  profile,
  cappedMaxDpr,
  rootRef,
  active,
}: {
  profile: GpuProfile;
  cappedMaxDpr: number;
  rootRef: React.RefObject<HTMLDivElement | null>;
  active: boolean;
}) {
  const { gl } = useThree();
  const sampleRef = useRef({
    warmupSec: 0,
    windowSec: 0,
    frameCount: 0,
    frameMsSum: 0,
  });
  const dprStateRef = useRef<AdaptiveDprState>({
    currentDpr: profile.isSoftware ? 1 : cappedMaxDpr,
    slowWindows: 0,
    fastWindows: 0,
    cooldownRemaining: 0,
  });

  useEffect(() => {
    dprStateRef.current.currentDpr = profile.isSoftware ? 1 : cappedMaxDpr;
  }, [cappedMaxDpr, profile.isSoftware]);

  useFrame((_, delta) => {
    if (!active || profile.isSoftware || (typeof document !== "undefined" && document.hidden)) return;
    // Ignore tab-restore or breakpoint pause spikes
    if (delta <= 0 || delta > 0.25) return;

    const s = sampleRef.current;
    if (s.warmupSec < 1.0) {
      s.warmupSec += delta;
      return;
    }

    s.windowSec += delta;
    s.frameCount += 1;
    s.frameMsSum += delta * 1000;

    if (s.windowSec < 1.5 || s.frameCount < 10) return;

    const avgMs = s.frameMsSum / s.frameCount;
    const prevDpr = dprStateRef.current.currentDpr;
    const nextDpr = stepAdaptiveDpr(dprStateRef.current, avgMs, cappedMaxDpr, s.windowSec);

    s.windowSec = 0;
    s.frameCount = 0;
    s.frameMsSum = 0;

    if (Math.abs(nextDpr - prevDpr) > 0.01) {
      gl.setPixelRatio(nextDpr);
      if (import.meta.env.DEV && rootRef.current) {
        rootRef.current.dataset["graphics"] = `${profile.tier}:${nextDpr.toFixed(2)}:p${profile.particleCount}`;
      }
    }
  });

  return null;
}

/**
 * Procedural PBR studio IBL rig (zero external HDR fetches, zero JSM sub-imports) + WebGL context-loss guard.
 * Synthesizes an obsidian-and-champagne architectural softbox room from resolved semantic CSS tokens
 * so MeshPhysicalMaterial brushed metals and obsidian glass catch crisp studio highlights.
 */
function StudioEnvironmentRig({
  runtime,
  isSoftware,
}: {
  runtime: React.RefObject<WorldRuntimeState>;
  isSoftware: boolean;
}) {
  const { gl, scene, invalidate } = useThree();

  useEffect(() => {
    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      const tokens = syncRuntimeThemeTokens(runtime.current);
      const pmrem = new THREE.PMREMGenerator(gl);
      const envScene = new THREE.Scene();
      envScene.background = tokens.voidColor.clone().lerp(tokens.surface, 0.55);

      const boxGeo = new THREE.BoxGeometry(1, 1, 1);
      const tempMaterials: THREE.Material[] = [];

      const addPanel = (
        baseColor: THREE.Color,
        intensity: number,
        pos: [number, number, number],
        scale: [number, number, number],
      ) => {
        const mat = new THREE.MeshBasicMaterial({
          color: baseColor.clone().multiplyScalar(intensity),
          toneMapped: false,
        });
        tempMaterials.push(mat);
        const mesh = new THREE.Mesh(boxGeo, mat);
        mesh.position.set(pos[0], pos[1], pos[2]);
        mesh.scale.set(scale[0], scale[1], scale[2]);
        envScene.add(mesh);
      };

      // Architectural 3-point softbox room driven strictly by semantic tokens:
      // overhead champagne skylight, warm alabaster diffuser, smoked-bronze kicker, platinum-cyan rim
      const coolRim = tokens.platinum.clone().lerp(tokens.cyan, 0.28);
      const floorBounce = tokens.surface.clone().lerp(tokens.cyanEdge, 0.14);
      addPanel(tokens.champagneSoft, 3.1, [5, 7, 5], [7.5, 0.24, 5]);
      addPanel(tokens.alabaster, 2.0, [-6, 4, 6], [4.5, 3.2, 0.24]);
      addPanel(coolRim, 2.3, [-6, -1.2, -7], [6.2, 2.6, 0.24]);
      addPanel(tokens.smokedBronze, 1.9, [7, -2.2, -4], [0.24, 4.8, 6]);
      addPanel(floorBounce, 0.75, [0, -6.5, 0], [12, 0.24, 12]);

      envTarget = pmrem.fromScene(envScene, 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = isSoftware ? 0.55 : 0.86;

      boxGeo.dispose();
      tempMaterials.forEach((m) => m.dispose());
      pmrem.dispose();
      invalidate();
    } catch {
      // Safe fallback if a WebGL context refuses PMREM generation
    }

    const canvas = gl.domElement;
    const onContextLost = (event: Event) => {
      event.preventDefault();
    };
    const onContextRestored = () => {
      invalidate();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    return () => {
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      if (envTarget) {
        if (scene.environment === envTarget.texture) {
          scene.environment = null;
        }
        envTarget.dispose();
      }
    };
  }, [gl, invalidate, isSoftware, runtime, scene]);

  return null;
}

/**
 * Core camera & lighting rig: syncs directly with shared sceneState, updates the curved
 * camera spline, pointer inertia, click shockwave, X-Ray telemetry blend, and
 * chapter mood palette once per frame before all stage layers read `runtime.current`.
 */
function WorldCameraRig({
  input,
  runtime,
  resonanceRef,
  rootRef,
  reduce,
  animated,
}: {
  input: React.RefObject<Input>;
  runtime: React.RefObject<WorldRuntimeState>;
  resonanceRef: React.RefObject<ResonancePulseState>;
  rootRef: React.RefObject<HTMLDivElement | null>;
  reduce: boolean;
  animated: boolean;
}) {
  const { camera } = useThree();
  const fogRef = useRef<THREE.FogExp2>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const cursorLightRef = useRef<THREE.PointLight>(null);
  const camKickRef = useRef({ z: 0, pitch: 0, roll: 0 });
  const prevResonanceRef = useRef(0);
  const prevScrollYRef = useRef(0);
  const prevSceneScrollRef = useRef(0);
  const prevDevRotRef = useRef("");
  const maxScrollRef = useRef(1);

  const cameraPath = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(0.0, 0.25, 8.0),
          new THREE.Vector3(1.1, 0.58, 1.5),
          new THREE.Vector3(-1.0, -0.2, -5.0),
          new THREE.Vector3(0.9, 0.42, -11.5),
          new THREE.Vector3(-0.82, -0.18, -18.0),
          new THREE.Vector3(0.72, 0.36, -24.5),
          new THREE.Vector3(-0.52, 0.12, -31.0),
          new THREE.Vector3(0.0, 0.28, -37.5),
        ],
        false,
        "catmullrom",
        0.5,
      ),
    [],
  );

  // Sync static light & fog colors from resolved CSS tokens on mount
  useEffect(() => {
    const state = runtime.current;
    fogRef.current?.color.copy(state.voidColor);
    if (hemiRef.current) {
      hemiRef.current.color.copy(state.champagneSoft);
      hemiRef.current.groundColor.copy(state.voidColor).lerp(state.surfaceColor, 0.9);
    }
    keyLightRef.current?.color.copy(state.champagneSoft);
    if (rimLightRef.current) {
      rimLightRef.current.color.copy(state.platinum).lerp(state.cyan, 0.28);
    }
  }, [runtime]);

  // Cache max scroll height on resize/DOM size change so useFrame NEVER forces layout reflow
  useEffect(() => {
    const measure = () => {
      maxScrollRef.current = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
    };
    measure();
    window.addEventListener("resize", measure, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(document.documentElement);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, []);

  useEffect(() => {
    camera.position.set(0, 0.25, 8);
    camera.lookAt(0, 0, -10);
  }, [camera]);

  useFrame(({ size, invalidate }, delta) => {
    if (reduce || (typeof document !== "undefined" && document.hidden)) return;
    const dt = Math.min(delta, 0.05);
    const state = runtime.current;
    state.time += dt;

    // 1. Synchronize directly from sceneState, inertial scrollPhysics, and native scrollY fallback
    const curScrollY = window.scrollY;
    const rawDeltaY = curScrollY - prevScrollYRef.current;
    const domChanged = Math.abs(rawDeltaY) > 0.5;
    prevScrollYRef.current = curScrollY;
    const fallbackVel = THREE.MathUtils.clamp(
      rawDeltaY / Math.max(dt, 0.008) / 2200,
      -1.8,
      1.8,
    );

    const sceneVel = sceneState.scrollVelocity;
    const physVel = scrollPhysics.normVelocity;
    const targetVel =
      Math.abs(sceneVel) >= Math.abs(physVel) && Math.abs(sceneVel) > 0.004
        ? sceneVel
        : Math.abs(physVel) > 0.004
          ? physVel
          : fallbackVel;

    state.scrollVel = damp(state.scrollVel, targetVel, dt, 6.8);
    state.absScrollVel = Math.abs(state.scrollVel);

    const domScroll = THREE.MathUtils.clamp(curScrollY / maxScrollRef.current, 0, 1);
    const sceneScrollChanged = Math.abs(sceneState.scrollProgress - prevSceneScrollRef.current) > 0.0005;
    prevSceneScrollRef.current = sceneState.scrollProgress;
    const targetScroll = !domChanged && sceneScrollChanged ? sceneState.scrollProgress : domScroll;
    state.scrollProgress = damp(state.scrollProgress, targetScroll, dt, 4.8);

    // Sync discrete chapter, leadership cube index, and X-Ray telemetry blend
    state.activeChapterIndex = CHAPTER_INDEX_MAP[sceneState.activeChapter];
    state.activeLeadershipIndex = sceneState.activeLeadershipIndex;
    const targetXray = sceneState.xrayMode ? 1 : 0;
    state.xrayBlend = damp(state.xrayBlend, targetXray, dt, 6.2);

    // 2. Silky damped lerp inertia for pointer position & velocity
    state.smoothPointer.x = damp(state.smoothPointer.x, input.current.x, dt, 4.6);
    state.smoothPointer.y = damp(state.smoothPointer.y, input.current.y, dt, 4.6);
    state.smoothVel.x = damp(state.smoothVel.x, input.current.vx, dt, 6.4);
    state.smoothVel.y = damp(state.smoothVel.y, input.current.vy, dt, 6.4);
    const velDecay = Math.exp(-dt * 6.8);
    input.current.vx *= velDecay;
    input.current.vy *= velDecay;

    const instantSpeed = Math.min(
      Math.hypot(state.smoothVel.x, state.smoothVel.y) * 1.4,
      2.4,
    );
    state.smoothSpeed = damp(state.smoothSpeed, instantSpeed, dt, 5.2);

    // 3. Smooth decay of click shockwave + resonance pulse
    input.current.shock = Math.max(0, input.current.shock - dt * 0.95);
    state.shock = input.current.shock;
    state.shockX = input.current.shockX;
    state.shockY = input.current.shockY;

    const res = resonanceRef.current;
    if (res.value > prevResonanceRef.current + 0.3) {
      camKickRef.current.z = 0.56;
      camKickRef.current.pitch = -res.y * 0.032 + 0.016;
      camKickRef.current.roll = -res.x * 0.026;
    }
    res.value = Math.max(0, res.value - dt * 0.72);
    prevResonanceRef.current = res.value;
    camKickRef.current.z = damp(camKickRef.current.z, 0, dt, 6.2);
    camKickRef.current.pitch = damp(camKickRef.current.pitch, 0, dt, 6.6);
    camKickRef.current.roll = damp(camKickRef.current.roll, 0, dt, 6.6);

    state.aspectScale = THREE.MathUtils.clamp(size.width / 1280, 0.72, 1.28);

    // 4. Synchronize WebGL lighting & shader palette with chapter mood + X-Ray cyan
    const moodAttr =
      typeof document !== "undefined"
        ? document.documentElement.dataset["chapterMood"]
        : undefined;
    const basePalette = resolveChapterMoodPalette(moodAttr);
    const cyanPalette = resolveCyanObsidianPalette();
    _targetPrimary.copy(basePalette.primary).lerp(cyanPalette.primary, state.xrayBlend * 0.88);
    _targetSecondary.copy(basePalette.secondary).lerp(cyanPalette.secondary, state.xrayBlend * 0.88);
    _targetHighlight.copy(basePalette.highlight).lerp(cyanPalette.highlight, state.xrayBlend * 0.78);

    const moodBlend = 1 - Math.exp(-2.8 * dt);
    state.moodPrimary.lerp(_targetPrimary, moodBlend);
    state.moodSecondary.lerp(_targetSecondary, moodBlend);
    state.moodHighlight.lerp(_targetHighlight, moodBlend);
    fogRef.current?.color.copy(state.voidColor);
    cursorLightRef.current?.color.copy(state.moodPrimary);

    // 5. Curved 3D Spline Camera Flight + Velocity-Driven FOV Warp, Banking & Resonance Micro-Kick
    const px = state.smoothPointer.x;
    const py = state.smoothPointer.y;
    const splineT = THREE.MathUtils.clamp(state.scrollProgress * 0.88, 0, 0.88);
    const lookT = THREE.MathUtils.clamp(splineT + 0.11, 0.05, 0.999);
    cameraPath.getPointAt(splineT, _camPos);
    cameraPath.getPointAt(lookT, _camLook);

    const targetCamX = _camPos.x + px * 1.25;
    const targetCamY = _camPos.y - py * 0.85 - state.scrollVel * 0.3;
    const targetCamZ = _camPos.z - state.absScrollVel * 0.6 - camKickRef.current.z;

    camera.position.x = damp(camera.position.x, targetCamX, dt, 3.8);
    camera.position.y = damp(camera.position.y, targetCamY, dt, 3.8);
    camera.position.z = damp(camera.position.z, targetCamZ, dt, 3.4);

    const turnBias = _camLook.x - _camPos.x;
    const targetPitch =
      (_camLook.y - _camPos.y) * 0.06 - state.scrollVel * 0.02 - py * 0.024 + camKickRef.current.pitch;
    const targetYaw = -turnBias * 0.042 - px * 0.03;
    const targetRoll =
      -turnBias * 0.024 - px * 0.022 - state.scrollVel * 0.012 + camKickRef.current.roll;
    camera.rotation.x = damp(camera.rotation.x, targetPitch, dt, 4.0);
    camera.rotation.y = damp(camera.rotation.y, targetYaw, dt, 3.6);
    camera.rotation.z = damp(camera.rotation.z, targetRoll, dt, 3.6);

    const targetFov = 50 + Math.min(state.absScrollVel * 10.5, 11.5) + camKickRef.current.z * 4.8;
    const perspective = camera as THREE.PerspectiveCamera;
    if (perspective.isPerspectiveCamera && Math.abs(perspective.fov - targetFov) > 0.01) {
      perspective.fov = damp(perspective.fov, targetFov, dt, 4.4);
      perspective.updateProjectionMatrix();
    }

    // 6. Cursor-tracking accent light
    if (cursorLightRef.current) {
      cursorLightRef.current.position.set(
        camera.position.x + px * 9.0 + 1.4,
        camera.position.y - py * 5.8 + 1.0 - state.scrollVel * 1.2,
        camera.position.z - 3.8,
      );
      cursorLightRef.current.intensity =
        22 + state.smoothSpeed * 7 + state.shock * 12 + res.value * 18 + state.absScrollVel * 6;
    }

    // 7. Dev-only rotation telemetry attribute (throttled via string comparison)
    if (import.meta.env.DEV && rootRef.current) {
      const rotToken = `${camera.rotation.y.toFixed(2)}:${camera.rotation.x.toFixed(2)}:ch${state.activeChapterIndex}:ld${state.activeLeadershipIndex}`;
      if (rotToken !== prevDevRotRef.current) {
        prevDevRotRef.current = rotToken;
        rootRef.current.dataset["rotation"] = rotToken;
      }
    }

    // Continuous silky loop while visible & active; drops to 0 FPS immediately when hidden or reduced
    if (animated && (typeof document === "undefined" || !document.hidden)) {
      invalidate();
    }
  });

  return (
    <>
      <fogExp2 ref={fogRef} attach="fog" args={[runtime.current.voidColor, 0.0185]} />
      <hemisphereLight
        ref={hemiRef}
        args={[runtime.current.champagneSoft, runtime.current.surfaceColor, 0.92]}
      />
      <directionalLight
        ref={keyLightRef}
        position={[5, 6, 8]}
        intensity={1.9}
        color={runtime.current.champagneSoft}
      />
      <directionalLight
        ref={rimLightRef}
        position={[-7, -2, -10]}
        intensity={1.2}
        color={runtime.current.platinum}
      />
      <pointLight
        ref={cursorLightRef}
        position={[2, 1, 4.2]}
        color={runtime.current.moodPrimary}
        intensity={22}
        distance={42}
      />
    </>
  );
}

/* ============================================================================
   SINGLE-CANVAS 3D WORLD ORCHESTRATOR
   Strictly mounts ONE WebGL <Canvas> across the entire app:
     1. Topographic Contour Horizon          (world-map chunk)
     2. Instanced Portal Gates & Warp Field  (world-warp chunk)
     3. Atmosphere Engine (Dust + Cages)     (world-atmosphere chunk)
     + ChapterWorldGroups (Ch 01–08 morphing architectural Louvre field)
     + MonogramSculpture (traced 3D STS relief from src/data/monogram.ts)
     + VelocityPostFx (directional dispersion, 35mm grain, vignette, X-Ray HUD)
     + AdaptiveDprSampler (sustained-interval rolling DPR control)
   ============================================================================ */

export default function World({
  mode: _mode = "terrain",
  focus: _focus = 0,
}: {
  mode: Mode;
  focus?: number;
}) {
  const gpuProfile: GpuProfile = useMemo(() => getGpuProfile(), []);
  const root = useRef<HTMLDivElement>(null);
  const invalidateRef = useRef<(() => void) | null>(null);
  const [readyCount, setReadyCount] = useState<WorldReadyCount>(0);
  const [warpAllowed, setWarpAllowed] = useState(false);
  const [atmosphereAllowed, setAtmosphereAllowed] = useState(false);
  const [xrayActive, setXrayActive] = useState<boolean>(() => sceneState.xrayMode);
  const [sceneReady, setSceneReady] = useState(false);

  const input = useRef<Input>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    yaw: -0.22,
    pitch: 0.08,
    velocity: 0,
    dragging: false,
    shock: 0,
    shockX: 0,
    shockY: -0.06,
    activeUntil: typeof performance !== "undefined" ? performance.now() + 1800 : 0,
  });

  const resonanceRef = useRef<ResonancePulseState>({ value: 0, x: 0, y: 0 });

  // Lazy-init runtime without running getComputedStyle/getImageData on re-renders
  const runtimeRef = useRef<WorldRuntimeState | null>(null);
  if (runtimeRef.current === null) {
    runtimeRef.current = createInitialRuntimeState(
      sceneState.xrayMode,
      CHAPTER_INDEX_MAP[sceneState.activeChapter],
      sceneState.activeLeadershipIndex,
    );
  }
  const runtime = runtimeRef as React.RefObject<WorldRuntimeState>;

  const { active, reduce } = useActivity(root, true);
  const motion = usePortfolioMotion();
  const stopped = motion.paused || reduce;
  const animated = active && !stopped;
  const cappedMaxDpr = Math.min(gpuProfile.maxDpr, 1.5);

  const bindInvalidate = useCallback((fn: () => void) => {
    invalidateRef.current = fn;
  }, []);

  const wakeCanvas = useCallback((ms = 1400) => {
    if (typeof document !== "undefined" && document.hidden) return;
    input.current.activeUntil = Math.max(input.current.activeUntil, performance.now() + ms);
    invalidateRef.current?.();
  }, []);

  // Hydrate semantic CSS tokens once on client mount (zero per-render DOM readback)
  useEffect(() => {
    syncRuntimeThemeTokens(runtime.current);
  }, [runtime]);

  // Expose DEV-only graphics tier telemetry on root element
  useEffect(() => {
    if (import.meta.env.DEV && root.current) {
      root.current.dataset["graphics"] = `${gpuProfile.tier}:${cappedMaxDpr.toFixed(2)}:p${gpuProfile.particleCount}`;
    }
  }, [cappedMaxDpr, gpuProfile.particleCount, gpuProfile.tier]);

  // Subscribe to discrete sceneState changes to wake the canvas & mirror data-xray
  useEffect(() => {
    return subscribeSceneState((snapshot, key) => {
      if (key === "xrayMode") {
        setXrayActive(snapshot.xrayMode);
      }
      if (key !== "sfxEnabled") {
        wakeCanvas(2000);
      }
    });
  }, [wakeCanvas]);

  // Stage 1 -> Stage 2 handoff: only import WarpTunnelLayer after Stage 1 (Map) has painted
  const handleMapReady = useCallback(() => {
    if (root.current) root.current.dataset["sceneReady"] = "true";
    setSceneReady(true);
    setReadyCount((prev) => markWorldStageReady(prev, "map"));
    wakeCanvas(1200);
  }, [wakeCanvas]);

  // Stage 2 -> Stage 3 handoff: only import AtmosphereEngineLayer after Stage 2 (Warp) has painted
  const handleWarpReady = useCallback(() => {
    setReadyCount((prev) => markWorldStageReady(prev, "warp"));
    wakeCanvas(1200);
  }, [wakeCanvas]);

  const handleAtmosphereReady = useCallback(() => {
    setReadyCount((prev) => markWorldStageReady(prev, "atmosphere"));
    wakeCanvas(1200);
  }, [wakeCanvas]);

  useEffect(() => {
    if (!canMountWorldStage("warp", readyCount) || warpAllowed) return;
    return scheduleAfterIdle(() => {
      setWarpAllowed(true);
      wakeCanvas(1200);
    }, 90);
  }, [readyCount, warpAllowed, wakeCanvas]);

  useEffect(() => {
    if (!canMountWorldStage("atmosphere", readyCount) || atmosphereAllowed) return;
    return scheduleAfterIdle(() => {
      setAtmosphereAllowed(true);
      wakeCanvas(1400);
    }, 120);
  }, [readyCount, atmosphereAllowed, wakeCanvas]);

  useEffect(() => {
    if (stopped) return;
    const move = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      const dx = nx - input.current.x;
      const dy = ny - input.current.y;
      input.current.vx = THREE.MathUtils.clamp(input.current.vx * 0.48 + dx * 15, -3.2, 3.2);
      input.current.vy = THREE.MathUtils.clamp(input.current.vy * 0.48 - dy * 15, -3.2, 3.2);
      input.current.x = nx;
      input.current.y = ny;
      wakeCanvas(1800);
    };
    const down = (e: PointerEvent) => {
      move(e);
      input.current.shock = 1;
      input.current.shockX = input.current.x;
      input.current.shockY = input.current.y;
      if (import.meta.env.DEV && root.current) {
        root.current.dataset["shock"] = String(
          Number(root.current.dataset["shock"] ?? 0) + 1,
        );
      }
      wakeCanvas(2200);
    };
    const dblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, input, textarea, select, [contenteditable='true'], [role='button']")) {
        return;
      }
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      resonanceRef.current.value = 1;
      resonanceRef.current.x = nx;
      resonanceRef.current.y = ny;
      input.current.shock = 1;
      input.current.shockX = nx;
      input.current.shockY = ny;
      if (import.meta.env.DEV && root.current) {
        root.current.dataset["shock"] = String(
          Number(root.current.dataset["shock"] ?? 0) + 3,
        );
      }
      wakeCanvas(2600);
    };
    const onScroll = () => wakeCanvas(2000);
    const moodObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => wakeCanvas(1500))
        : null;
    moodObserver?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-chapter-mood"],
    });
    const onVisibility = () => {
      if (!document.hidden) wakeCanvas(1600);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("dblclick", dblClick, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      moodObserver?.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("dblclick", dblClick);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [stopped, wakeCanvas]);

  const activeStage = getActiveStageLabel(readyCount);

  return (
    <div
      ref={root}
      data-rendering={animated ? "animated" : "idle"}
      data-3d-stage={activeStage}
      data-scene-ready={sceneReady ? "true" : "false"}
      data-xray={xrayActive ? "true" : "false"}
      className="terrain-surface pointer-events-none"
      style={{ zIndex: 0, isolation: "isolate" }}
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, cappedMaxDpr]}
        frameloop="demand"
        camera={{ position: [0, 0, 8], fov: 50 }}
        gl={{
          alpha: true,
          antialias: gpuProfile.antialias,
          depth: true,
          stencil: false,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        onCreated={({ gl, scene, camera }) => {
          gl.setPixelRatio(
            gpuProfile.isSoftware
              ? 1
              : Math.min(Math.max(1, window.devicePixelRatio || 1), gpuProfile.maxDpr, 1.5),
          );
          if (!gpuProfile.isSoftware) {
            try {
              gl.compile(scene, camera);
            } catch {
              // Safe fallback if a browser context defers shader compilation
            }
          }
          invalidateRef.current?.();
        }}
      >
        <InvalidateBridge onBind={bindInvalidate} active={animated} />
        <AdaptiveDprSampler
          profile={gpuProfile}
          cappedMaxDpr={cappedMaxDpr}
          rootRef={root}
          active={animated}
        />
        <StudioEnvironmentRig runtime={runtime} isSoftware={gpuProfile.isSoftware} />
        <WorldCameraRig
          input={input}
          runtime={runtime}
          resonanceRef={resonanceRef}
          rootRef={root}
          reduce={stopped}
          animated={animated}
        />

        {/* Modular Chapter 01–08 Architectural Formations inside the single Canvas */}
        <StageErrorBoundary>
          <ChapterWorldGroups
            runtime={runtime}
            resonanceRef={resonanceRef}
            profile={gpuProfile}
            reduce={stopped}
          />
        </StageErrorBoundary>

        {/* Traced 3D STS Monogram Relief strictly from src/data/monogram.ts (Ch 01 flank) */}
        <StageErrorBoundary>
          <MonogramSculpture
            runtime={runtime}
            profile={gpuProfile}
            reduce={stopped}
          />
        </StageErrorBoundary>

        {/* Stage 1: Sculptural Topographic Contour Horizon (loads first) */}
        <StageErrorBoundary>
          <Suspense fallback={null}>
            <LazyTerrainMapLayer
              runtime={runtime}
              profile={gpuProfile}
              reduce={stopped}
              onReady={handleMapReady}
            />
          </Suspense>
        </StageErrorBoundary>

        {/* Stage 2: Instanced Kinetic Portal Gates & Peripheral Warp Filaments */}
        {warpAllowed && (
          <StageErrorBoundary>
            <Suspense fallback={null}>
              <LazyWarpTunnelLayer
                runtime={runtime}
                profile={gpuProfile}
                reduce={stopped}
                onReady={handleWarpReady}
              />
            </Suspense>
          </StageErrorBoundary>
        )}

        {/* Stage 3: Atmosphere Engine — Bokeh Dust Constellation & Polyhedral Monoliths */}
        {atmosphereAllowed && (
          <StageErrorBoundary>
            <Suspense fallback={null}>
              <LazyAtmosphereEngineLayer
                runtime={runtime}
                profile={gpuProfile}
                reduce={stopped}
                onReady={handleAtmosphereReady}
              />
            </Suspense>
          </StageErrorBoundary>
        )}

        {/* Full-screen zero-dependency GLSL optical pass (grain, vignette, edge sheen, X-Ray HUD) */}
        <StageErrorBoundary>
          <VelocityPostFx
            runtime={runtime}
            resonanceRef={resonanceRef}
            reduce={stopped}
          />
        </StageErrorBoundary>
      </Canvas>
    </div>
  );
}

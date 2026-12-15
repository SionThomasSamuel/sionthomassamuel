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
import { getGpuProfile, type GpuProfile } from "./gpuTier";
import { damp } from "./motion";
import { usePortfolioMotion } from "./MotionProvider";
import {
  canMountWorldStage,
  getActiveStageLabel,
  markWorldStageReady,
  type WorldReadyCount,
} from "./stageLoader";
import {
  CHAPTER_MOOD_PALETTES,
  tokenColor,
  type ChapterMoodKey,
  type Input,
  type WorldRuntimeState,
} from "./worldRuntime";

const LazyTerrainMapLayer = lazy(loadTerrainMapChunk);
const LazyWarpTunnelLayer = lazy(loadWarpTunnelChunk);
const LazyAtmosphereEngineLayer = lazy(loadAtmosphereEngineChunk);

// Pre-allocated module-scope math helpers (zero GC pressure inside useFrame)
const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();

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
 * Procedural PBR studio IBL rig (zero external HDR fetches, zero JSM sub-imports) + WebGL context-loss guard.
 * Synthesizes an obsidian-and-champagne architectural softbox room via pure THREE + PMREMGenerator
 * so MeshPhysicalMaterial obsidian glass and brushed champagne metals catch authentic highlights.
 */
function StudioEnvironmentRig({ isSoftware }: { isSoftware: boolean }) {
  const { gl, scene, invalidate } = useThree();

  useEffect(() => {
    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(gl);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color("#09090E");

      const boxGeo = new THREE.BoxGeometry(1, 1, 1);
      const tempMaterials: THREE.Material[] = [];

      const addPanel = (
        color: string,
        intensity: number,
        pos: [number, number, number],
        scale: [number, number, number],
      ) => {
        const mat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(color).multiplyScalar(intensity),
          toneMapped: false,
        });
        tempMaterials.push(mat);
        const mesh = new THREE.Mesh(boxGeo, mat);
        mesh.position.set(pos[0], pos[1], pos[2]);
        mesh.scale.set(scale[0], scale[1], scale[2]);
        envScene.add(mesh);
      };

      // Architectural 3-point softbox strips: warm champagne overhead key, alabaster fill, cool platinum rim
      addPanel("#F5DFA9", 3.2, [5, 7, 5], [7, 0.25, 5]);
      addPanel("#FFF8EA", 2.2, [-6, 4, 6], [4.5, 3.2, 0.25]);
      addPanel("#CBD5E1", 2.4, [-6, -1.5, -7], [6, 2.6, 0.25]);
      addPanel("#E2C07D", 1.8, [7, -2.5, -4], [0.25, 4.5, 6]);
      addPanel("#3B3224", 0.9, [0, -6.5, 0], [12, 0.25, 12]);

      envTarget = pmrem.fromScene(envScene, 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = isSoftware ? 0.55 : 0.82;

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
  }, [gl, invalidate, isSoftware, scene]);

  return null;
}

/**
 * Lightweight core rig: updates the shared camera spline, pointer inertia,
 * click shockwave, and chapter mood palette once per frame before the 3
 * lazily-loaded stage layers read `runtime.current`.
 */
function WorldCameraRig({
  input,
  runtime,
  reduce,
}: {
  input: React.RefObject<Input>;
  runtime: React.RefObject<WorldRuntimeState>;
  reduce: boolean;
}) {
  const { camera } = useThree();
  const cursorLightRef = useRef<THREE.PointLight>(null);
  const prevScrollYRef = useRef(0);
  const maxScrollRef = useRef(1);

  const cameraPath = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(0.0, 0.25, 8.0),
          new THREE.Vector3(1.15, 0.62, 1.5),
          new THREE.Vector3(-1.05, -0.22, -5.0),
          new THREE.Vector3(0.95, 0.45, -11.5),
          new THREE.Vector3(-0.85, -0.18, -18.0),
          new THREE.Vector3(0.75, 0.38, -24.5),
          new THREE.Vector3(-0.55, 0.12, -31.0),
          new THREE.Vector3(0.0, 0.3, -37.5),
        ],
        false,
        "catmullrom",
        0.5,
      ),
    [],
  );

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
    if (reduce) return;
    const dt = Math.min(delta, 0.05);
    const state = runtime.current;
    state.time += dt;

    // 1. Combine live inertial scrollPhysics with native fallback (zero layout reflow)
    const curScrollY = window.scrollY;
    const rawDeltaY = curScrollY - prevScrollYRef.current;
    prevScrollYRef.current = curScrollY;
    const fallbackVel = THREE.MathUtils.clamp(
      rawDeltaY / Math.max(dt, 0.008) / 2200,
      -1.8,
      1.8,
    );
    const targetVel =
      Math.abs(scrollPhysics.normVelocity) > 0.005
        ? scrollPhysics.normVelocity
        : fallbackVel;
    state.scrollVel = damp(state.scrollVel, targetVel, dt, 6.8);
    state.absScrollVel = Math.abs(state.scrollVel);

    const targetScroll = THREE.MathUtils.clamp(curScrollY / maxScrollRef.current, 0, 1);
    state.scrollProgress = damp(state.scrollProgress, targetScroll, dt, 4.8);

    // 2. Silky damped lerp inertia for pointer position & velocity
    state.smoothPointer.x = damp(state.smoothPointer.x, input.current.x, dt, 4.6);
    state.smoothPointer.y = damp(state.smoothPointer.y, input.current.y, dt, 4.6);
    state.smoothVel.x = damp(state.smoothVel.x, input.current.vx, dt, 6.4);
    state.smoothVel.y = damp(state.smoothVel.y, input.current.vy, dt, 6.4);
    const velDecay = Math.exp(-dt * 6.8);
    input.current.vx *= velDecay;
    input.current.vy *= velDecay;

    const instantSpeed = Math.min(
      Math.hypot(state.smoothVel.x, state.smoothVel.y) * 1.45,
      2.5,
    );
    state.smoothSpeed = damp(state.smoothSpeed, instantSpeed, dt, 5.2);

    // 3. Smooth decay of click shockwave
    input.current.shock = Math.max(0, input.current.shock - dt * 0.95);
    state.shock = input.current.shock;
    state.shockX = input.current.shockX;
    state.shockY = input.current.shockY;
    state.aspectScale = THREE.MathUtils.clamp(size.width / 1280, 0.72, 1.28);

    // 4. Smoothly synchronize WebGL lighting & shader palette with active CSS chapter mood
    const moodAttr =
      typeof document !== "undefined"
        ? (document.documentElement.dataset["chapterMood"] as ChapterMoodKey | undefined)
        : undefined;
    const targetPalette =
      (moodAttr && CHAPTER_MOOD_PALETTES[moodAttr]) || CHAPTER_MOOD_PALETTES.champagne;
    const moodBlend = 1 - Math.exp(-2.6 * dt);
    state.moodPrimary.lerp(targetPalette.primary, moodBlend);
    state.moodSecondary.lerp(targetPalette.secondary, moodBlend);
    state.moodHighlight.lerp(targetPalette.highlight, moodBlend);
    cursorLightRef.current?.color.copy(state.moodPrimary);

    // 5. Curved 3D Spline Camera Flight + Velocity-Driven FOV Warp & Banking
    const px = state.smoothPointer.x;
    const py = state.smoothPointer.y;
    const splineT = THREE.MathUtils.clamp(state.scrollProgress * 0.88, 0, 0.88);
    const lookT = THREE.MathUtils.clamp(splineT + 0.11, 0.05, 0.999);
    cameraPath.getPointAt(splineT, _camPos);
    cameraPath.getPointAt(lookT, _camLook);

    const targetCamX = _camPos.x + px * 1.35;
    const targetCamY = _camPos.y - py * 0.9 - state.scrollVel * 0.34;
    const targetCamZ = _camPos.z - state.absScrollVel * 0.65;

    camera.position.x = damp(camera.position.x, targetCamX, dt, 3.8);
    camera.position.y = damp(camera.position.y, targetCamY, dt, 3.8);
    camera.position.z = damp(camera.position.z, targetCamZ, dt, 3.4);

    const turnBias = _camLook.x - _camPos.x;
    const targetPitch =
      (_camLook.y - _camPos.y) * 0.06 - state.scrollVel * 0.022 - py * 0.025;
    const targetYaw = -turnBias * 0.045 - px * 0.032;
    const targetRoll =
      -turnBias * 0.028 - px * 0.026 - state.scrollVel * 0.014;
    camera.rotation.x = damp(camera.rotation.x, targetPitch, dt, 4.0);
    camera.rotation.y = damp(camera.rotation.y, targetYaw, dt, 3.6);
    camera.rotation.z = damp(camera.rotation.z, targetRoll, dt, 3.6);

    const targetFov = 50 + Math.min(state.absScrollVel * 11.5, 12.5);
    const perspective = camera as THREE.PerspectiveCamera;
    if (perspective.isPerspectiveCamera && Math.abs(perspective.fov - targetFov) > 0.01) {
      perspective.fov = damp(perspective.fov, targetFov, dt, 4.4);
      perspective.updateProjectionMatrix();
    }

    // 6. Cursor-tracking champagne light
    if (cursorLightRef.current) {
      cursorLightRef.current.position.set(
        camera.position.x + px * 9.5 + 1.2,
        camera.position.y - py * 6.2 + 1.0 - state.scrollVel * 1.4,
        camera.position.z - 3.8,
      );
      cursorLightRef.current.intensity =
        15 + state.smoothSpeed * 6 + state.shock * 10 + state.absScrollVel * 5;
    }

    // Demand-mode scheduling: full frame rate while interacting/settling, then 0 FPS idle
    const now = performance.now();
    const stillActive =
      now < input.current.activeUntil ||
      state.shock > 0.005 ||
      state.absScrollVel > 0.008 ||
      state.smoothSpeed > 0.015 ||
      Math.abs(targetScroll - state.scrollProgress) > 0.002 ||
      Math.abs(targetCamX - camera.position.x) > 0.005 ||
      Math.abs(targetCamY - camera.position.y) > 0.005;
    if (stillActive) invalidate();
  });

  return (
    <>
      <fogExp2 attach="fog" args={["#050507", 0.022]} />
      <hemisphereLight args={["#F5E5C2", "#0D0C14", 0.84]} />
      <directionalLight position={[5, 6, 8]} intensity={1.55} color="#FFF8EA" />
      <directionalLight position={[-7, -2, -10]} intensity={0.72} color="#CBD5E1" />
      <pointLight
        ref={cursorLightRef}
        position={[2, 1, 4.2]}
        color={runtime.current.moodPrimary}
        intensity={15}
        distance={36}
      />
    </>
  );
}

/* ============================================================================
   STAGED 3D WORLD CANVAS ORCHESTRATOR
   Strictly loads & mounts 3 separate code-split WebGL bundles in order:
     1. Interactive Topography Map Floor   (world-map chunk)
     2. Warp Tunnel & Parting Portal Gates (world-warp chunk)
     3. Atmosphere Engine (Dust + Prisms)  (world-atmosphere chunk)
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

  const runtime = useRef<WorldRuntimeState>({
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
    moodPrimary: tokenColor("--champagne", "#E2C07D"),
    moodSecondary: tokenColor("--smoked-bronze", "#B59460"),
    moodHighlight: tokenColor("--foreground", "#FAFAFA"),
  });

  const { active, reduce } = useActivity(root, true);
  const motion = usePortfolioMotion();
  const stopped = motion.paused || reduce;
  const animated = active && !stopped;

  const wakeCanvas = useCallback((ms = 1400) => {
    input.current.activeUntil = Math.max(input.current.activeUntil, performance.now() + ms);
    invalidateRef.current?.();
  }, []);

  // Stage 1 -> Stage 2 handoff: only import WarpTunnelLayer after Stage 1 (Map) has painted
  const handleMapReady = useCallback(() => {
    if (root.current) root.current.dataset["sceneReady"] = "true";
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
    const onScroll = () => wakeCanvas(2000);
    const moodObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => wakeCanvas(1500))
        : null;
    moodObserver?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-chapter-mood"],
    });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      moodObserver?.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [stopped, wakeCanvas]);

  const activeStage = getActiveStageLabel(readyCount);

  return (
    <div
      ref={root}
      data-rendering={animated ? "animated" : "idle"}
      data-3d-stage={activeStage}
      className="terrain-surface pointer-events-none"
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, Math.min(gpuProfile.maxDpr, 2)]}
        frameloop="demand"
        camera={{ position: [0, 0, 8], fov: 50 }}
        gl={{
          alpha: true,
          antialias: gpuProfile.antialias,
          depth: true,
          stencil: false,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
        onCreated={({ gl, scene, camera }) => {
          gl.setPixelRatio(
            gpuProfile.isSoftware
              ? 1
              : Math.min(Math.max(1, window.devicePixelRatio || 1), gpuProfile.maxDpr, 2),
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
        <InvalidateBridge
          onBind={(fn) => {
            invalidateRef.current = fn;
          }}
          active={animated}
        />
        <StudioEnvironmentRig isSoftware={gpuProfile.isSoftware} />
        <WorldCameraRig input={input} runtime={runtime} reduce={stopped} />

        {/* Stage 1: Interactive Gold-Meridian Topography Map Floor (loads first) */}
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

        {/* Stage 2: Warp Tunnel & Parting Portal Gates (loads only after Stage 1 draws) */}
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

        {/* Stage 3: Atmosphere Engine — Dust Constellation & Floating Crystal Monoliths (loads only after Stage 2 draws) */}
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
      </Canvas>
    </div>
  );
}

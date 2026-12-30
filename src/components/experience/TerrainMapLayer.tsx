import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { GpuProfile } from "./gpuTier";
import { StageReadyBeacon, type WorldRuntimeState } from "./worldRuntime";

/* ============================================================================
   STAGE 1 CHUNK — Sculptural Topographic Elevation Contour Horizon
   Soft flowing iso-elevation ridges dissolving smoothly into obsidian void;
   crisp architectural gridlines appear strictly inside X-Ray CAD mode.
   ============================================================================ */

const contourFloorVertexShader = `
uniform float uTime;
uniform float uScroll;
uniform float uScrollVel;
uniform float uShock;
uniform float uXray;
uniform float uChessBlend;
uniform vec2 uPointer;
varying vec2 vWorldXZ;
varying float vElev;
varying float vDist;
varying float vShockWave;
varying float vChessSquare;
varying float vChessMask;
varying vec2 vNdc;

void main() {
  vec3 pos = position;
  float worldX = pos.x;
  float worldZ = -pos.y - uScroll * 44.0;

  // Sculpted organic elevation valley down the reading corridor, terraced flanks
  float corridorMask = smoothstep(4.2, 20.0, abs(worldX));
  float ridgeA = sin(worldX * 0.19 + uTime * 0.22) * cos(worldZ * 0.14 + uTime * 0.15);
  float ridgeB = sin((worldX * 0.12 - worldZ * 0.1) + uTime * 0.18) * 0.62;
  float speedBoost = 1.0 + clamp(abs(uScrollVel) * 0.7, 0.0, 1.0);
  float organicElev = (ridgeA + ridgeB) * (0.38 + corridorMask * 1.95) * speedBoost;

  // Chapter 05 subtle tactical elevation relief zone
  vec2 boardCoord = vec2(worldX, -pos.y + 14.0) / 3.0 + vec2(4.0, 4.0);
  vec2 inBoard = step(vec2(0.0), boardCoord) * (vec2(1.0) - step(vec2(8.0), boardCoord));
  float boardMask = inBoard.x * inBoard.y * uChessBlend;
  vec2 cellIdx = floor(clamp(boardCoord, vec2(0.0), vec2(7.999)));
  float checker = mod(cellIdx.x + cellIdx.y, 2.0);
  float chessElev = (checker * 0.34 - 0.1) + sin(uTime * 0.62 + cellIdx.x * 0.52 - cellIdx.y * 0.38) * 0.05;

  float elev = mix(organicElev, organicElev * 0.45 + chessElev * 1.65, boardMask);

  // Expanding ripple impulse on click
  vec2 shockOrigin = vec2(uPointer.x * 11.0, -14.0);
  float dShock = length(vec2(pos.x, -pos.y) - shockOrigin);
  float sTerm = (dShock - (1.0 - uShock) * 28.0) * 0.34;
  float shockRing = exp(-(sTerm * sTerm)) * uShock;
  elev += shockRing * (1.05 + uXray * 0.32);

  pos.z += elev;
  vWorldXZ = vec2(worldX, worldZ);
  vElev = elev;
  vShockWave = shockRing;
  vChessSquare = checker;
  vChessMask = boardMask;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  vDist = length(mv.xyz);
  vec4 clip = projectionMatrix * mv;
  vNdc = clip.xy / max(clip.w, 0.0001);
  gl_Position = clip;
}
`;

const contourFloorFragmentShader = `
uniform vec3 uChampagne;
uniform vec3 uBronze;
uniform vec3 uAlabaster;
uniform vec3 uCyan;
uniform float uScroll;
uniform float uScrollVel;
uniform float uTime;
uniform float uXray;
varying vec2 vWorldXZ;
varying float vElev;
varying float vDist;
varying float vShockWave;
varying float vChessSquare;
varying float vChessMask;
varying vec2 vNdc;

// GLSL ES 1.0 / WebGL2 safe analytic anti-aliased line (only used in X-Ray CAD & chess relief)
float gridLineAA(vec2 coord, float spacing, float thickness, float dist) {
  vec2 cell = abs(fract(coord / spacing - 0.5) - 0.5);
  float aa = clamp((dist * 0.0024) / spacing, 0.006, 0.11) * thickness;
  float line = min(cell.x, cell.y);
  return 1.0 - smoothstep(0.0, aa, line);
}

void main() {
  // Primary visual in default mode: sculptural topographic iso-elevation contour ridges
  float isoDist = abs(fract(vElev * 1.15 - 0.5) - 0.5);
  float isoAA = clamp(0.036 + vDist * 0.0014, 0.036, 0.14);
  float primaryContour = 1.0 - smoothstep(0.0, isoAA, isoDist);

  float secondaryIso = abs(fract(vElev * 2.3 - 0.25) - 0.5);
  float subContour = 1.0 - smoothstep(0.0, isoAA * 1.15, secondaryIso);

  // Soft valley-to-ridge tonal crest shading (gives depth without wallpaper grid lines)
  float ridgeCrest = smoothstep(0.45, 2.35, vElev);

  // Subtle architectural grid lines appear strictly inside X-Ray CAD telemetry mode
  float xrayMajor = gridLineAA(vWorldXZ, 6.0, 1.35, vDist) * uXray;
  float xrayMinor = gridLineAA(vWorldXZ, 2.0, 0.95, vDist) * uXray;

  // Chapter 05 chessboard perimeter & cell sheen
  float chessGrid = gridLineAA(vWorldXZ, 3.0, 1.4, vDist) * vChessMask;
  float chessFill = vChessSquare * vChessMask * 0.09;

  // Gentle traveling depth pulse
  float scanD = fract(vWorldXZ.y * 0.036 + uTime * 0.12) - 0.5;
  float scanWave = exp(-(scanD * scanD) * 72.0);

  // Soft radial/horizon fade dissolving smoothly into obsidian
  float distFade = (1.0 - smoothstep(14.0, 52.0, vDist)) * smoothstep(2.8, 8.6, vDist);
  float heroActive = 1.0 - smoothstep(0.05, 0.2, uScroll);
  float leftCalm = mix(1.0, smoothstep(-0.65, 0.35, vNdc.x) * 0.85 + 0.15, heroActive);
  float ch6Active = smoothstep(0.59, 0.69, uScroll) * (1.0 - smoothstep(0.75, 0.86, uScroll));
  float ch6Calm = mix(1.0, 0.42, ch6Active);

  float alpha = (
    primaryContour * (0.24 + uXray * 0.34) +
    subContour * 0.06 +
    ridgeCrest * 0.075 +
    xrayMajor * 0.34 +
    xrayMinor * 0.14 +
    chessGrid * 0.22 +
    chessFill +
    scanWave * (primaryContour * 0.26 + xrayMajor * 0.2) * (1.0 + clamp(abs(uScrollVel) * 0.5, 0.0, 0.6)) +
    vShockWave * 0.38
  ) * distFade * leftCalm * ch6Calm;

  if (alpha < 0.004) discard;

  vec3 warmCol = mix(uBronze, uChampagne, clamp(primaryContour * 0.72 + ridgeCrest * 0.65 + chessFill * 2.5, 0.0, 1.0));
  vec3 gradedCol = mix(warmCol, uCyan, clamp(uXray * 0.92, 0.0, 0.96));
  vec3 col = mix(
    gradedCol,
    uAlabaster,
    clamp(scanWave * primaryContour * 0.42 + vShockWave * 0.62 + primaryContour * uXray * 0.35, 0.0, 0.85)
  );

  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.62));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export default function TerrainMapLayer({
  runtime,
  profile,
  reduce,
  onReady,
}: {
  runtime: React.RefObject<WorldRuntimeState>;
  profile: GpuProfile;
  reduce: boolean;
  onReady?: () => void;
}) {
  const { camera, invalidate } = useThree();
  const floorRef = useRef<THREE.Mesh>(null);

  const floorAssets = useMemo(() => {
    const segs = profile.tier === "high" ? 48 : profile.tier === "medium" ? 32 : 20;
    const geometry = new THREE.PlaneGeometry(118, 118, segs, segs);
    const uniforms = {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uScrollVel: { value: 0 },
      uShock: { value: 0 },
      uXray: { value: 0 },
      uChessBlend: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uChampagne: { value: runtime.current.moodPrimary.clone() },
      uBronze: { value: runtime.current.moodSecondary.clone() },
      uAlabaster: { value: runtime.current.moodHighlight.clone() },
      uCyan: { value: runtime.current.cyan.clone() },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: contourFloorVertexShader,
      fragmentShader: contourFloorFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    return { geometry, material, uniforms };
  }, [profile.tier, runtime]);

  useEffect(() => {
    invalidate();
    return () => {
      floorAssets.geometry.dispose();
      floorAssets.material.dispose();
    };
  }, [floorAssets, invalidate]);

  useFrame(() => {
    if (reduce || (typeof document !== "undefined" && document.hidden)) return;
    const state = runtime.current;
    const chapterScroll = state.scrollProgress * 7;
    const distChess = Math.abs(chapterScroll - 4);
    const chessScrollBlend = Math.max(0, 1 - THREE.MathUtils.smoothstep(distChess, 0.35, 1.25));
    const chessActiveBoost = state.activeChapterIndex === 4 ? 0.55 : 0;

    floorAssets.uniforms.uTime.value = state.time;
    floorAssets.uniforms.uScroll.value = state.scrollProgress;
    floorAssets.uniforms.uScrollVel.value = state.scrollVel;
    floorAssets.uniforms.uShock.value = state.shock;
    floorAssets.uniforms.uXray.value = state.xrayBlend;
    floorAssets.uniforms.uChessBlend.value = Math.max(chessScrollBlend, chessActiveBoost);
    floorAssets.uniforms.uPointer.value.copy(state.smoothPointer);
    floorAssets.uniforms.uChampagne.value.copy(state.moodPrimary);
    floorAssets.uniforms.uBronze.value.copy(state.moodSecondary);
    floorAssets.uniforms.uAlabaster.value.copy(state.moodHighlight);
    floorAssets.uniforms.uCyan.value.copy(state.cyan);

    if (floorRef.current) {
      floorRef.current.position.x = camera.position.x * 0.35;
      floorRef.current.position.y = -5.65 - state.absScrollVel * 0.22;
      floorRef.current.position.z = camera.position.z - 22;
    }
  });

  return (
    <>
      <StageReadyBeacon onReady={onReady} />
      <mesh
        ref={floorRef}
        geometry={floorAssets.geometry}
        material={floorAssets.material}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -5.65, -14]}
        frustumCulled={false}
      />
    </>
  );
}

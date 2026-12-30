import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { GpuProfile } from "./gpuTier";
import { StageReadyBeacon, type WorldRuntimeState } from "./worldRuntime";

/* ============================================================================
   STAGE 1 CHUNK — Interactive Architectural Gold-Meridian Topography Map Floor
   Loaded first so the interactive undulating map surface paints immediately
   before the warp tunnel and atmosphere engine chunks are fetched.
   ============================================================================ */

const meridianFloorVertexShader = `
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
  // Plane is rotated -PI/2 around X, so local (x, y) maps to world (x, -z)
  float worldX = pos.x;
  float worldZ = -pos.y - uScroll * 46.0;

  // Sculpted architectural topography: valley corridor down the center, rising terraced ridges on the flanks
  float corridorMask = smoothstep(3.5, 18.0, abs(worldX));
  float ridgeA = sin(worldX * 0.22 + uTime * 0.28) * cos(worldZ * 0.16 + uTime * 0.18);
  float ridgeB = sin((worldX * 0.14 - worldZ * 0.11) + uTime * 0.22) * 0.65;
  float speedBoost = 1.0 + clamp(abs(uScrollVel) * 0.85, 0.0, 1.2);
  float organicElev = (ridgeA + ridgeB) * (0.42 + corridorMask * 1.85) * speedBoost;

  // Chapter 05 tactical 8x8 chessboard heightfield zone along central corridor
  vec2 boardCoord = vec2(worldX, -pos.y + 14.0) / 3.0 + vec2(4.0, 4.0);
  vec2 inBoard = step(vec2(0.0), boardCoord) * (vec2(1.0) - step(vec2(8.0), boardCoord));
  float boardMask = inBoard.x * inBoard.y * uChessBlend;
  vec2 cellIdx = floor(clamp(boardCoord, vec2(0.0), vec2(7.999)));
  float checker = mod(cellIdx.x + cellIdx.y, 2.0);
  float chessElev = (checker * 0.36 - 0.12) + sin(uTime * 0.7 + cellIdx.x * 0.55 - cellIdx.y * 0.4) * 0.06;

  float elev = mix(organicElev, organicElev * 0.48 + chessElev * 1.85, boardMask);

  // Expanding ripple ring when clicking anywhere on the viewport
  vec2 shockOrigin = vec2(uPointer.x * 11.0, -14.0);
  float dShock = length(vec2(pos.x, -pos.y) - shockOrigin);
  float sTerm = (dShock - (1.0 - uShock) * 28.0) * 0.35;
  float shockRing = exp(-(sTerm * sTerm)) * uShock;
  elev += shockRing * (1.2 + uXray * 0.35);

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

const meridianFloorFragmentShader = `
uniform vec3 uChampagne;
uniform vec3 uBronze;
uniform vec3 uAlabaster;
uniform vec3 uCyan;
uniform float uScroll;
uniform float uScrollVel;
uniform float uTime;
uniform float uXray;
uniform float uChessBlend;
varying vec2 vWorldXZ;
varying float vElev;
varying float vDist;
varying float vShockWave;
varying float vChessSquare;
varying float vChessMask;
varying vec2 vNdc;

// GLSL ES 1.0 / WebGL2 safe analytic anti-aliased grid (no fwidth extension required)
float gridLineAA(vec2 coord, float spacing, float thickness, float dist) {
  vec2 cell = abs(fract(coord / spacing - 0.5) - 0.5);
  float aa = clamp((dist * 0.0024) / spacing, 0.006, 0.11) * thickness;
  float line = min(cell.x, cell.y);
  return 1.0 - smoothstep(0.0, aa, line);
}

void main() {
  // Subtle architectural meridians supporting the sculptural Louvre centerpiece
  float major = gridLineAA(vWorldXZ, 6.0, 1.45, vDist);
  float minor = gridLineAA(vWorldXZ, 2.0, 1.05, vDist);

  float isoDist = abs(fract(vElev * 1.45 - 0.5) - 0.5);
  float isoAA = clamp(0.048 + vDist * 0.0014, 0.048, 0.16);
  float contour = 1.0 - smoothstep(0.0, isoAA, isoDist);

  float chessGrid = gridLineAA(vWorldXZ, 3.0, 1.55, vDist) * vChessMask;
  float chessFill = vChessSquare * vChessMask * 0.1;

  float railDist = min(abs(vWorldXZ.x - 6.0), abs(vWorldXZ.x + 6.0));
  float railGlow = exp(-railDist * 1.4) * (0.42 + clamp(abs(uScrollVel) * 0.65, 0.0, 0.78));

  float scanD = fract(vWorldXZ.y * 0.042 + uTime * 0.16) - 0.5;
  float scanWave = exp(-(scanD * scanD) * 82.0);

  float distFade = (1.0 - smoothstep(16.0, 56.0, vDist)) * smoothstep(2.6, 8.2, vDist);
  float heroActive = 1.0 - smoothstep(0.05, 0.18, uScroll);
  float leftCalm = mix(1.0, smoothstep(-0.7, 0.35, vNdc.x) * 0.85 + 0.15, heroActive);
  float ch6Active = smoothstep(0.59, 0.69, uScroll) * (1.0 - smoothstep(0.75, 0.86, uScroll));
  float ch6Calm = mix(1.0, 0.45, ch6Active);

  float elevGlow = smoothstep(0.32, 2.2, vElev) * 0.46;
  float xrayBoost = uXray;

  // Dialed ~40% quieter so the unified Louvre Ribbon Sculpture commands the foreground
  float alpha = (
    major * (0.31 + xrayBoost * 0.34) +
    minor * (0.1 + xrayBoost * 0.18) +
    contour * (0.09 + xrayBoost * 0.42) +
    chessGrid * 0.22 +
    chessFill +
    railGlow * 0.32 +
    scanWave * (major * 0.28 + 0.04) * (1.0 + xrayBoost * 0.48) +
    vShockWave * 0.48
  ) * distFade * leftCalm * ch6Calm;
  if (alpha < 0.004) discard;

  vec3 warmCol = mix(uBronze, uChampagne, clamp(major * 0.82 + elevGlow + railGlow * 0.6 + chessFill * 2.2, 0.0, 1.0));
  vec3 gradedCol = mix(warmCol, uCyan, clamp(elevGlow * 0.22 + xrayBoost * 0.92, 0.0, 0.98));
  vec3 col = mix(
    gradedCol,
    uAlabaster,
    clamp(scanWave * major * 0.48 + vShockWave * 0.72 + contour * xrayBoost * 0.42 + abs(uScrollVel) * railGlow * 0.38, 0.0, 0.9)
  );

  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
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
    const segs = profile.tier === "high" ? 44 : profile.tier === "medium" ? 30 : 20;
    const geometry = new THREE.PlaneGeometry(116, 116, segs, segs);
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
      uCyan: { value: new THREE.Color("#67E8F9") },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: meridianFloorVertexShader,
      fragmentShader: meridianFloorFragmentShader,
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

    if (floorRef.current) {
      floorRef.current.position.x = camera.position.x * 0.35;
      floorRef.current.position.y = -5.65 - state.absScrollVel * 0.25;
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

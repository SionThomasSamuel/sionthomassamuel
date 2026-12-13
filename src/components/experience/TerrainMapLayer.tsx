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
uniform vec2 uPointer;
varying vec2 vWorldXZ;
varying float vElev;
varying float vDist;
varying float vShockWave;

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
  float elev = (ridgeA + ridgeB) * (0.42 + corridorMask * 1.85) * speedBoost;

  // Subtle ripple ring when clicking anywhere on the viewport
  vec2 shockOrigin = vec2(uPointer.x * 11.0, -14.0);
  float dShock = length(vec2(pos.x, -pos.y) - shockOrigin);
  float shockRing = exp(-pow((dShock - (1.0 - uShock) * 28.0) * 0.35, 2.0)) * uShock;
  elev += shockRing * 1.15;

  pos.z += elev;
  vWorldXZ = vec2(worldX, worldZ);
  vElev = elev;
  vShockWave = shockRing;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  vDist = length(mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const meridianFloorFragmentShader = `
uniform vec3 uChampagne;
uniform vec3 uBronze;
uniform vec3 uAlabaster;
uniform float uScrollVel;
uniform float uTime;
varying vec2 vWorldXZ;
varying float vElev;
varying float vDist;
varying float vShockWave;

float gridLine(vec2 coord, float spacing, float thickness) {
  vec2 scaled = coord / spacing;
  vec2 g = abs(fract(scaled - 0.5) - 0.5) / max(fwidth(scaled), vec2(0.0005));
  float line = min(g.x, g.y);
  return 1.0 - smoothstep(0.0, thickness, line);
}

void main() {
  // Major 6-unit architectural coordinate meridians + delicate 2-unit subdivisions
  float major = gridLine(vWorldXZ, 6.0, 1.35);
  float minor = gridLine(vWorldXZ, 2.0, 1.05);

  // Twin luminous corridor guide rails flanking the spline flight path
  float railDist = min(abs(vWorldXZ.x - 6.0), abs(vWorldXZ.x + 6.0));
  float railGlow = exp(-railDist * 1.65) * (0.55 + clamp(abs(uScrollVel) * 0.75, 0.0, 0.9));

  // Traveling champagne pulse wave gliding forward along Z
  float scanWave = exp(-pow(fract(vWorldXZ.y * 0.045 + uTime * 0.14) - 0.5, 2.0) * 95.0);

  // Smooth distance & lateral horizon attenuation so the floor melts seamlessly into obsidian
  float distFade = (1.0 - smoothstep(14.0, 56.0, vDist)) * smoothstep(3.0, 9.0, vDist);
  float elevGlow = smoothstep(0.35, 2.2, vElev) * 0.42;

  float alpha = (major * 0.34 + minor * 0.1 + railGlow * 0.38 + scanWave * major * 0.32 + vShockWave * 0.45) * distFade;
  if (alpha < 0.004) discard;

  vec3 col = mix(uBronze, uChampagne, clamp(major * 0.75 + elevGlow + railGlow * 0.6, 0.0, 1.0));
  col = mix(col, uAlabaster, clamp(scanWave * major * 0.5 + vShockWave * 0.75 + abs(uScrollVel) * railGlow * 0.45, 0.0, 0.85));

  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.82));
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
    const segs = profile.tier === "high" ? 44 : profile.tier === "medium" ? 32 : 24;
    const geometry = new THREE.PlaneGeometry(116, 116, segs, segs);
    const uniforms = {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uScrollVel: { value: 0 },
      uShock: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uChampagne: { value: runtime.current.moodPrimary.clone() },
      uBronze: { value: runtime.current.moodSecondary.clone() },
      uAlabaster: { value: runtime.current.moodHighlight.clone() },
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
    if (reduce) return;
    const state = runtime.current;
    floorAssets.uniforms.uTime.value = state.time;
    floorAssets.uniforms.uScroll.value = state.scrollProgress;
    floorAssets.uniforms.uScrollVel.value = state.scrollVel;
    floorAssets.uniforms.uShock.value = state.shock;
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

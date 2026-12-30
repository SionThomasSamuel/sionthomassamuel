import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { GpuProfile } from "./gpuTier";
import { StageReadyBeacon, type WorldRuntimeState } from "./worldRuntime";

/* ============================================================================
   STAGE 2 CHUNK — Hyper-Speed Warp Tunnel & Scroll-Driven Kinetic Portal Gates
   Loaded strictly AFTER Stage 1 (TerrainMapLayer) draws its first frame.
   ============================================================================ */

const _warpDummy = new THREE.Object3D();
const _cyanColor = new THREE.Color("#38E1F5");
const _blendedAccent = new THREE.Color();
const GATE_COUNT = 6;
const GATE_SPAN = 54;

type WarpStreakSeed = {
  angle: number;
  radius: number;
  zOffset: number;
  speedMul: number;
  baseScale: number;
};

export default function WarpTunnelLayer({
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
  const warpMeshRef = useRef<THREE.InstancedMesh>(null);
  const gateGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const gateLeftRefs = useRef<Array<THREE.Group | null>>([]);
  const gateRightRefs = useRef<Array<THREE.Group | null>>([]);

  const warpCount = profile.tier === "high" ? 64 : profile.tier === "medium" ? 44 : 28;
  const warpSeeds = useMemo<WarpStreakSeed[]>(() => {
    const list: WarpStreakSeed[] = [];
    for (let i = 0; i < warpCount; i++) {
      // Hollow peripheral cylinder so warp streaks frame the viewport without obscuring central reading copy
      const angle = (i * 2.3999632) % (Math.PI * 2);
      const radius = 6.2 + ((i * 0.6180339) % 1) * 9.8;
      list.push({
        angle,
        radius,
        zOffset: ((i * 0.7548776) % 1) * 52,
        speedMul: 0.75 + ((i * 0.381966) % 1) * 0.75,
        baseScale: 0.75 + ((i * 0.2913) % 1) * 0.75,
      });
    }
    return list;
  }, [warpCount]);

  const assets = useMemo(() => {
    const baseColor = runtime.current.moodPrimary.clone();
    const warpGeometry = new THREE.BoxGeometry(0.026, 0.026, 1.0);
    const warpMaterial = new THREE.MeshBasicMaterial({
      color: baseColor,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Architectural kinetic portal gate beams (rectangular monolith columns + luminous chamfer trims + wireframe edges)
    const gatePillarGeo = new THREE.BoxGeometry(0.36, 9.2, 0.56);
    const gatePillarEdgesGeo = new THREE.EdgesGeometry(gatePillarGeo);
    const gateTrimGeo = new THREE.BoxGeometry(0.032, 9.24, 0.032);
    const gateFinGeo = new THREE.BoxGeometry(1.65, 0.045, 0.24);

    const gateObsidianMat = new THREE.MeshPhysicalMaterial({
      color: "#09090D",
      metalness: 0.86,
      roughness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.14,
      reflectivity: 0.9,
      envMapIntensity: 1.35,
      emissive: "#151006",
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.84,
    });

    const gateGoldTrimMat = new THREE.MeshPhysicalMaterial({
      color: baseColor.clone(),
      metalness: 0.94,
      roughness: 0.18,
      anisotropy: profile.isSoftware ? 0 : 0.75,
      anisotropyRotation: Math.PI / 4,
      envMapIntensity: 1.5,
      emissive: baseColor.clone(),
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });

    const gateWireMat = new THREE.LineBasicMaterial({
      color: baseColor.clone(),
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      warpGeometry,
      warpMaterial,
      gatePillarGeo,
      gatePillarEdgesGeo,
      gateTrimGeo,
      gateFinGeo,
      gateObsidianMat,
      gateGoldTrimMat,
      gateWireMat,
    };
  }, [profile.isSoftware, runtime]);

  useEffect(() => {
    invalidate();
    return () => {
      assets.warpGeometry.dispose();
      assets.warpMaterial.dispose();
      assets.gatePillarGeo.dispose();
      assets.gatePillarEdgesGeo.dispose();
      assets.gateTrimGeo.dispose();
      assets.gateFinGeo.dispose();
      assets.gateObsidianMat.dispose();
      assets.gateGoldTrimMat.dispose();
      assets.gateWireMat.dispose();
    };
  }, [assets, invalidate]);

  useFrame(() => {
    if (reduce || (typeof document !== "undefined" && document.hidden)) return;
    const state = runtime.current;
    const { scrollProgress, scrollVel, absScrollVel, shock, aspectScale, time: t, xrayBlend } = state;

    // Smoothly taper tunnel presence in Ch 05-08 so focal terrain, leadership cube, and horizon monoliths stay crisp
    const focalTaper = 1 - THREE.MathUtils.smoothstep(scrollProgress, 0.46, 0.66) * 0.68;

    _blendedAccent.copy(state.moodPrimary).lerp(_cyanColor, xrayBlend * 0.92);
    assets.warpMaterial.color.copy(_blendedAccent);
    assets.gateGoldTrimMat.color.copy(_blendedAccent);
    assets.gateGoldTrimMat.emissive.copy(_blendedAccent);
    assets.gateGoldTrimMat.emissiveIntensity =
      (0.32 + Math.min(absScrollVel * 0.28, 0.34) + shock * 0.22 + xrayBlend * 0.32) * focalTaper;
    assets.gateGoldTrimMat.opacity =
      (0.38 + Math.min(absScrollVel * 0.18, 0.2) + shock * 0.1) * focalTaper;
    assets.gateObsidianMat.opacity = THREE.MathUtils.lerp(0.46 * focalTaper, 0.08 * focalTaper, xrayBlend);

    assets.gateWireMat.color.copy(_blendedAccent);
    assets.gateWireMat.opacity =
      (0.14 + xrayBlend * 0.46 + Math.min(absScrollVel * 0.12, 0.18)) *
      Math.max(focalTaper, xrayBlend * 0.52);

    // 1. Scroll-Driven Kinetic Obsidian Portal Gates (parting smoothly open as you pass through)
    for (let i = 0; i < GATE_COUNT; i++) {
      const gate = gateGroupRefs.current[i];
      if (!gate) continue;
      const spacing = GATE_SPAN / GATE_COUNT;
      const baseZ = -i * spacing;
      const rawRel = baseZ - camera.position.z + scrollProgress * 10;
      const wrappedRel =
        ((((rawRel + GATE_SPAN - 4) % GATE_SPAN) + GATE_SPAN) % GATE_SPAN) - GATE_SPAN + 4;
      const worldZ = camera.position.z + wrappedRel;

      const gateT = THREE.MathUtils.clamp((8 - worldZ) / 46, 0, 1);
      const swayX = Math.sin(gateT * Math.PI * 3.0) * 0.85;
      gate.position.set(swayX, -0.3 + Math.cos(t * 0.35 + i) * 0.22, worldZ);

      const approach = 1 - THREE.MathUtils.smoothstep(Math.abs(wrappedRel + 3.5), 1.5, 18.0);
      const halfSpan = (7.4 + approach * (3.8 + absScrollVel * 1.4)) * aspectScale;
      const flareAngle = approach * 0.28 + scrollVel * 0.06;

      const leftPillar = gateLeftRefs.current[i];
      const rightPillar = gateRightRefs.current[i];
      if (leftPillar) {
        leftPillar.position.x = -halfSpan;
        leftPillar.rotation.y = flareAngle;
        leftPillar.rotation.z = approach * 0.05;
      }
      if (rightPillar) {
        rightPillar.position.x = halfSpan;
        rightPillar.rotation.y = -flareAngle;
        rightPillar.rotation.z = -approach * 0.05;
      }

      const nearFade = 1 - THREE.MathUtils.smoothstep(wrappedRel, -1.5, 2.2);
      const farFade = THREE.MathUtils.smoothstep(wrappedRel, -GATE_SPAN + 2, -GATE_SPAN + 12);
      const gateScale = Math.max(0.001, nearFade * farFade);
      gate.scale.setScalar(gateScale);
    }

    // 2. Hyper-Speed Scroll-Velocity Warp Filaments (whisper ambient, punchy only on fast scroll)
    const warpMesh = warpMeshRef.current;
    if (warpMesh) {
      const warpSpan = 52;
      const streakLen = 0.34 + Math.min(absScrollVel * 7.2, 9.2) + shock * 2.2;
      assets.warpMaterial.opacity =
        (0.11 + Math.min(absScrollVel * 0.42, 0.48) + shock * 0.16) *
        Math.max(focalTaper, Math.min(absScrollVel * 0.45, 0.45));

      for (let i = 0; i < warpSeeds.length; i++) {
        const seed = warpSeeds[i]!;
        const travel = (scrollProgress * 68 + t * (1.2 + absScrollVel * 8.5)) * seed.speedMul;
        const relZ = (((seed.zOffset + travel) % warpSpan) + warpSpan) % warpSpan - warpSpan + 5;
        const r = seed.radius * aspectScale * (1 - Math.min(absScrollVel * 0.06, 0.12));
        const swirlA = seed.angle + scrollProgress * 0.55 + t * 0.04 * seed.speedMul;

        _warpDummy.position.set(
          camera.position.x + Math.cos(swirlA) * r,
          camera.position.y + Math.sin(swirlA) * r * 0.68,
          camera.position.z + relZ,
        );
        _warpDummy.rotation.set(0, 0, swirlA);

        const edgeFade =
          (1 - THREE.MathUtils.smoothstep(relZ, -1.5, 3.0)) *
          THREE.MathUtils.smoothstep(relZ, -warpSpan + 2, -warpSpan + 10);
        const thickness =
          seed.baseScale * edgeFade * (0.85 + Math.min(absScrollVel * 0.4, 0.6));
        _warpDummy.scale.set(
          Math.max(0.001, thickness),
          Math.max(0.001, thickness),
          Math.max(0.001, streakLen * seed.baseScale * edgeFade),
        );
        _warpDummy.updateMatrix();
        warpMesh.setMatrixAt(i, _warpDummy.matrix);
      }
      warpMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <StageReadyBeacon onReady={onReady} />

      {/* Hyper-Speed Scroll-Velocity Warp Filaments (InstancedMesh) */}
      <instancedMesh
        ref={warpMeshRef}
        args={[assets.warpGeometry, assets.warpMaterial, warpCount]}
        frustumCulled={false}
      />

      {/* Scroll-Driven Kinetic Obsidian Portal Gates (Parting on Approach) */}
      {Array.from({ length: GATE_COUNT }, (_, idx) => (
        <group
          key={`gate-${idx}`}
          ref={(el) => {
            gateGroupRefs.current[idx] = el;
          }}
        >
          <group
            ref={(el) => {
              gateLeftRefs.current[idx] = el;
            }}
            position={[-7.2, 0, 0]}
          >
            <mesh geometry={assets.gatePillarGeo} material={assets.gateObsidianMat} />
            <lineSegments geometry={assets.gatePillarEdgesGeo} material={assets.gateWireMat} />
            <mesh
              geometry={assets.gateTrimGeo}
              material={assets.gateGoldTrimMat}
              position={[0.19, 0, 0.29]}
            />
            <mesh
              geometry={assets.gateFinGeo}
              material={assets.gateGoldTrimMat}
              position={[0.92, 4.55, 0.14]}
            />
            <mesh
              geometry={assets.gateFinGeo}
              material={assets.gateGoldTrimMat}
              position={[0.92, -4.55, 0.14]}
            />
          </group>

          <group
            ref={(el) => {
              gateRightRefs.current[idx] = el;
            }}
            position={[7.2, 0, 0]}
          >
            <mesh geometry={assets.gatePillarGeo} material={assets.gateObsidianMat} />
            <lineSegments geometry={assets.gatePillarEdgesGeo} material={assets.gateWireMat} />
            <mesh
              geometry={assets.gateTrimGeo}
              material={assets.gateGoldTrimMat}
              position={[-0.19, 0, 0.29]}
            />
            <mesh
              geometry={assets.gateFinGeo}
              material={assets.gateGoldTrimMat}
              position={[-0.92, 4.55, 0.14]}
            />
            <mesh
              geometry={assets.gateFinGeo}
              material={assets.gateGoldTrimMat}
              position={[-0.92, -4.55, 0.14]}
            />
          </group>
        </group>
      ))}
    </>
  );
}

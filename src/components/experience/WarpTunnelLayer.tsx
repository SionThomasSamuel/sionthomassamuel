import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { GpuProfile } from "./gpuTier";
import { StageReadyBeacon, type WorldRuntimeState } from "./worldRuntime";

/* ============================================================================
   STAGE 2 CHUNK — Instanced Kinetic Portal Gates & Peripheral Warp Filaments
   Loaded strictly AFTER Stage 1 (TerrainMapLayer) draws its first frame.
   Refactored from ~48 draw calls into 4 InstancedMesh batches + 1 merged
   wireframe LineSegments pass, with chamfered obsidian monolith geometry.
   ============================================================================ */

const _dummy = new THREE.Object3D();
const _gateMatrix = new THREE.Matrix4();
const _localMatrix = new THREE.Matrix4();
const _sideDummy = new THREE.Object3D();
const _blendedAccent = new THREE.Color();
const _tempPos = new THREE.Vector3();

const GATE_COUNT = 6;
const PILLAR_COUNT = GATE_COUNT * 2;
const FIN_COUNT = GATE_COUNT * 4;
const GATE_SPAN = 54;

type WarpStreakSeed = {
  angle: number;
  radius: number;
  zOffset: number;
  speedMul: number;
  baseScale: number;
};

/** Architectural chamfered monolith pillar cross-section extruded along Y. */
function createChamferedPillarGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hw = 0.19;
  const hd = 0.28;
  const c = 0.065;
  shape.moveTo(-hw + c, -hd);
  shape.lineTo(hw - c, -hd);
  shape.lineTo(hw, -hd + c);
  shape.lineTo(hw, hd - c);
  shape.lineTo(hw - c, hd);
  shape.lineTo(-hw + c, hd);
  shape.lineTo(-hw, hd - c);
  shape.lineTo(-hw, -hd + c);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 9.2,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 1,
    steps: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -4.6, 0);
  geo.computeVertexNormals();
  return geo;
}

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
  const pillarMeshRef = useRef<THREE.InstancedMesh>(null);
  const trimMeshRef = useRef<THREE.InstancedMesh>(null);
  const finMeshRef = useRef<THREE.InstancedMesh>(null);
  const wireSegmentsRef = useRef<THREE.LineSegments>(null);

  const warpCount = profile.tier === "high" ? 60 : profile.tier === "medium" ? 40 : 24;
  const warpSeeds = useMemo<WarpStreakSeed[]>(() => {
    const list: WarpStreakSeed[] = [];
    for (let i = 0; i < warpCount; i++) {
      // Hollow peripheral cylinder framing the viewport without crossing central editorial prose
      const angle = (i * 2.3999632) % (Math.PI * 2);
      const radius = 6.6 + ((i * 0.6180339) % 1) * 9.8;
      list.push({
        angle,
        radius,
        zOffset: ((i * 0.7548776) % 1) * 52,
        speedMul: 0.72 + ((i * 0.381966) % 1) * 0.72,
        baseScale: 0.72 + ((i * 0.2913) % 1) * 0.72,
      });
    }
    return list;
  }, [warpCount]);

  const assets = useMemo(() => {
    const baseColor = runtime.current.moodPrimary.clone();
    const voidCol = runtime.current.voidColor.clone();

    const warpGeometry = new THREE.BoxGeometry(0.022, 0.022, 1.0);
    const warpMaterial = new THREE.MeshBasicMaterial({
      color: baseColor.clone(),
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const gatePillarGeo = createChamferedPillarGeometry();
    const singleEdgeGeo = new THREE.EdgesGeometry(gatePillarGeo, 28);
    const baseEdgePositions = singleEdgeGeo.attributes["position"]!.array as Float32Array;
    const vertsPerPillar = baseEdgePositions.length / 3;
    const mergedEdgePositions = new Float32Array(baseEdgePositions.length * PILLAR_COUNT);
    const gateEdgesGeo = new THREE.BufferGeometry();
    gateEdgesGeo.setAttribute("position", new THREE.BufferAttribute(mergedEdgePositions, 3));

    const gateTrimGeo = new THREE.BoxGeometry(0.028, 9.24, 0.028);
    const gateFinGeo = new THREE.BoxGeometry(1.62, 0.04, 0.22);

    const gateObsidianMat = new THREE.MeshPhysicalMaterial({
      color: voidCol.clone().lerp(runtime.current.surfaceColor, 0.65),
      metalness: 0.88,
      roughness: 0.24,
      clearcoat: 0.9,
      clearcoatRoughness: 0.16,
      reflectivity: 0.9,
      envMapIntensity: 1.32,
      emissive: runtime.current.moodSecondary.clone(),
      emissiveIntensity: 0.05,
      transparent: true,
      opacity: 0.56,
    });

    const gateGoldTrimMat = new THREE.MeshPhysicalMaterial({
      color: baseColor.clone(),
      metalness: 0.94,
      roughness: 0.2,
      anisotropy: profile.isSoftware ? 0 : 0.72,
      anisotropyRotation: Math.PI / 4,
      envMapIntensity: 1.45,
      emissive: baseColor.clone(),
      emissiveIntensity: 0.36,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });

    const gateWireMat = new THREE.LineBasicMaterial({
      color: baseColor.clone(),
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      warpGeometry,
      warpMaterial,
      gatePillarGeo,
      singleEdgeGeo,
      baseEdgePositions,
      vertsPerPillar,
      mergedEdgePositions,
      gateEdgesGeo,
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
      assets.singleEdgeGeo.dispose();
      assets.gateEdgesGeo.dispose();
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

    const heroIntro = THREE.MathUtils.smoothstep(scrollProgress, 0.02, 0.14);
    const focalTaper =
      (1 - THREE.MathUtils.smoothstep(scrollProgress, 0.46, 0.66) * 0.68) * heroIntro;

    _blendedAccent.copy(state.moodPrimary).lerp(state.cyan, xrayBlend * 0.92);
    assets.warpMaterial.color.copy(_blendedAccent);
    assets.gateGoldTrimMat.color.copy(_blendedAccent);
    assets.gateGoldTrimMat.emissive.copy(_blendedAccent);
    assets.gateGoldTrimMat.emissiveIntensity =
      (0.28 + Math.min(absScrollVel * 0.25, 0.3) + shock * 0.2 + xrayBlend * 0.3) * focalTaper;
    assets.gateGoldTrimMat.opacity =
      (0.34 + Math.min(absScrollVel * 0.16, 0.18) + shock * 0.1) * focalTaper;

    assets.gateObsidianMat.color.copy(state.voidColor).lerp(state.surfaceColor, 0.72);
    assets.gateObsidianMat.emissive.copy(state.moodSecondary).lerp(state.cyanEdge, xrayBlend * 0.75);
    assets.gateObsidianMat.opacity = THREE.MathUtils.lerp(0.5 * focalTaper, 0.08 * focalTaper, xrayBlend);

    assets.gateWireMat.color.copy(_blendedAccent);
    assets.gateWireMat.opacity =
      (0.12 + xrayBlend * 0.46 + Math.min(absScrollVel * 0.1, 0.16)) *
      Math.max(focalTaper, xrayBlend * 0.52);

    const pillarMesh = pillarMeshRef.current;
    const trimMesh = trimMeshRef.current;
    const finMesh = finMeshRef.current;
    const wireMesh = wireSegmentsRef.current;
    const gatesVisible = focalTaper > 0.01;
    const wireVisible = gatesVisible || xrayBlend > 0.05;
    if (pillarMesh) pillarMesh.visible = gatesVisible;
    if (trimMesh) trimMesh.visible = gatesVisible;
    if (finMesh) finMesh.visible = gatesVisible;
    if (wireMesh) wireMesh.visible = wireVisible;

    const edgeAttr = assets.gateEdgesGeo.attributes["position"] as THREE.BufferAttribute;
    const edgeOut = assets.mergedEdgePositions;
    const edgeSrc = assets.baseEdgePositions;
    const stride = assets.vertsPerPillar * 3;

    // 1. Update all 6 parting kinetic portal gates via 3 InstancedMeshes + 1 merged edge buffer
    if (gatesVisible || wireVisible) for (let i = 0; i < GATE_COUNT; i++) {
      const spacing = GATE_SPAN / GATE_COUNT;
      const baseZ = -i * spacing;
      const rawRel = baseZ - camera.position.z + scrollProgress * 10;
      const wrappedRel =
        ((((rawRel + GATE_SPAN - 4) % GATE_SPAN) + GATE_SPAN) % GATE_SPAN) - GATE_SPAN + 4;
      const worldZ = camera.position.z + wrappedRel;

      const gateT = THREE.MathUtils.clamp((8 - worldZ) / 46, 0, 1);
      const swayX = Math.sin(gateT * Math.PI * 3.0) * 0.85;
      const nearFade = 1 - THREE.MathUtils.smoothstep(wrappedRel, -1.5, 2.2);
      const farFade = THREE.MathUtils.smoothstep(wrappedRel, -GATE_SPAN + 2, -GATE_SPAN + 12);
      const gateScale = Math.max(0.001, nearFade * farFade);

      const approach = 1 - THREE.MathUtils.smoothstep(Math.abs(wrappedRel + 3.5), 1.5, 18.0);
      const halfSpan = (7.4 + approach * (3.8 + absScrollVel * 1.35)) * aspectScale;
      const flareAngle = approach * 0.28 + scrollVel * 0.05;

      _dummy.position.set(swayX, -0.3 + Math.cos(t * 0.32 + i) * 0.2, worldZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(gateScale);
      _dummy.updateMatrix();
      _gateMatrix.copy(_dummy.matrix);

      for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
        const s = sideIdx === 0 ? -1 : 1;
        const pIndex = i * 2 + sideIdx;

        _sideDummy.position.set(s * halfSpan, 0, 0);
        _sideDummy.rotation.set(0, -s * flareAngle, -s * approach * 0.05);
        _sideDummy.scale.set(1, 1, 1);
        _sideDummy.updateMatrix();
        _localMatrix.multiplyMatrices(_gateMatrix, _sideDummy.matrix);

        if (pillarMesh) {
          pillarMesh.setMatrixAt(pIndex, _localMatrix);
        }

        // Transform pillar edge vertices into merged world-space LineSegments buffer
        const outBase = pIndex * stride;
        for (let k = 0; k < edgeSrc.length; k += 3) {
          _tempPos.set(edgeSrc[k]!, edgeSrc[k + 1]!, edgeSrc[k + 2]!);
          _tempPos.applyMatrix4(_localMatrix);
          edgeOut[outBase + k] = _tempPos.x;
          edgeOut[outBase + k + 1] = _tempPos.y;
          edgeOut[outBase + k + 2] = _tempPos.z;
        }

        if (trimMesh) {
          _sideDummy.position.set(s * halfSpan - s * 0.18, 0, 0.28);
          _sideDummy.updateMatrix();
          _localMatrix.multiplyMatrices(_gateMatrix, _sideDummy.matrix);
          trimMesh.setMatrixAt(pIndex, _localMatrix);
        }

        if (finMesh) {
          // Top and bottom cantilevered architectural fins
          const finBase = pIndex * 2;
          _sideDummy.position.set(s * (halfSpan - 0.9), 4.55, 0.14);
          _sideDummy.updateMatrix();
          _localMatrix.multiplyMatrices(_gateMatrix, _sideDummy.matrix);
          finMesh.setMatrixAt(finBase, _localMatrix);

          _sideDummy.position.set(s * (halfSpan - 0.9), -4.55, 0.14);
          _sideDummy.updateMatrix();
          _localMatrix.multiplyMatrices(_gateMatrix, _sideDummy.matrix);
          finMesh.setMatrixAt(finBase + 1, _localMatrix);
        }
      }
    }

    if (pillarMesh) pillarMesh.instanceMatrix.needsUpdate = true;
    if (trimMesh) trimMesh.instanceMatrix.needsUpdate = true;
    if (finMesh) finMesh.instanceMatrix.needsUpdate = true;
    edgeAttr.needsUpdate = true;

    // 2. Peripheral Scroll-Velocity Warp Filaments
    const warpMesh = warpMeshRef.current;
    if (warpMesh) {
      const warpSpan = 52;
      const streakLen = 0.3 + Math.min(absScrollVel * 6.8, 8.8) + shock * 2.0;
      assets.warpMaterial.opacity =
        (0.08 + Math.min(absScrollVel * 0.38, 0.44) + shock * 0.14) *
        Math.max(focalTaper, Math.min(absScrollVel * 0.4, 0.4));

      for (let i = 0; i < warpSeeds.length; i++) {
        const seed = warpSeeds[i]!;
        const travel = (scrollProgress * 66 + t * (1.1 + absScrollVel * 8.0)) * seed.speedMul;
        const relZ = ((((seed.zOffset + travel) % warpSpan) + warpSpan) % warpSpan) - warpSpan + 5;
        const r = seed.radius * aspectScale * (1 - Math.min(absScrollVel * 0.06, 0.12));
        const swirlA = seed.angle + scrollProgress * 0.5 + t * 0.036 * seed.speedMul;

        _dummy.position.set(
          camera.position.x + Math.cos(swirlA) * r,
          camera.position.y + Math.sin(swirlA) * r * 0.68,
          camera.position.z + relZ,
        );
        _dummy.rotation.set(0, 0, swirlA);

        const edgeFade =
          (1 - THREE.MathUtils.smoothstep(relZ, -1.5, 3.0)) *
          THREE.MathUtils.smoothstep(relZ, -warpSpan + 2, -warpSpan + 10);
        const thickness =
          seed.baseScale * edgeFade * (0.85 + Math.min(absScrollVel * 0.36, 0.52));
        _dummy.scale.set(
          Math.max(0.001, thickness),
          Math.max(0.001, thickness),
          Math.max(0.001, streakLen * seed.baseScale * edgeFade),
        );
        _dummy.updateMatrix();
        warpMesh.setMatrixAt(i, _dummy.matrix);
      }
      warpMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <StageReadyBeacon onReady={onReady} />
      <instancedMesh
        ref={warpMeshRef}
        args={[assets.warpGeometry, assets.warpMaterial, warpCount]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={pillarMeshRef}
        args={[assets.gatePillarGeo, assets.gateObsidianMat, PILLAR_COUNT]}
        frustumCulled={false}
        visible={false}
      />
      <instancedMesh
        ref={trimMeshRef}
        args={[assets.gateTrimGeo, assets.gateGoldTrimMat, PILLAR_COUNT]}
        frustumCulled={false}
        visible={false}
      />
      <instancedMesh
        ref={finMeshRef}
        args={[assets.gateFinGeo, assets.gateGoldTrimMat, FIN_COUNT]}
        frustumCulled={false}
        visible={false}
      />
      <lineSegments
        ref={wireSegmentsRef}
        geometry={assets.gateEdgesGeo}
        material={assets.gateWireMat}
        frustumCulled={false}
        visible={false}
      />
    </>
  );
}

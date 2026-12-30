import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { monogramContours } from "@/data/monogram";
import type { GpuProfile } from "./gpuTier";
import { containsPoint, damp } from "./motion";
import type { WorldRuntimeState } from "./worldRuntime";

/* ============================================================================
   TRACED 3D STS MONOGRAM RELIEF
   Built exclusively from pixel-boundary contours in src/data/monogram.ts
   (outer silhouettes + interior holes classified via containsPoint).
   Zero hand-drawn geometry, zero circular medallion backing, zero orbital rings.
   Mounted strictly inside Chapter 01 right flank, receding cleanly into Ch 02.
   ============================================================================ */

type PointTuple = readonly [number, number];
type ContourPolygon = readonly PointTuple[];

function polygonCentroid(points: ContourPolygon): PointTuple {
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < points.length; i++) {
    sx += points[i]?.[0] ?? 0;
    sy += points[i]?.[1] ?? 0;
  }
  const n = Math.max(points.length, 1);
  return [sx / n, sy / n];
}

function signedPolygonArea(points: ContourPolygon): number {
  let area = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[j]!;
    const b = points[i]!;
    area += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(area) * 0.5;
}

export function buildShapesFromContours(contours: readonly ContourPolygon[]): THREE.Shape[] {
  const ranked = contours
    .map((pts, index) => ({
      pts,
      index,
      area: signedPolygonArea(pts),
      centroid: polygonCentroid(pts),
    }))
    .sort((a, b) => b.area - a.area);

  const outers: Array<{ pts: ContourPolygon; shape: THREE.Shape }> = [];

  for (const entry of ranked) {
    const parent = outers.find((outer) => containsPoint(outer.pts, entry.centroid));
    if (parent) {
      const hole = new THREE.Path();
      entry.pts.forEach(([x, y], i) => {
        if (i === 0) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      });
      hole.closePath();
      parent.shape.holes.push(hole);
    } else {
      const shape = new THREE.Shape();
      entry.pts.forEach(([x, y], i) => {
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      });
      shape.closePath();
      outers.push({ pts: entry.pts, shape });
    }
  }

  return outers.map((entry) => entry.shape);
}

interface ReliefPart {
  tone: "green" | "silver";
  geometry: THREE.ExtrudeGeometry;
  edgesGeometry: THREE.EdgesGeometry;
}

export default function MonogramSculpture({
  runtime,
  profile,
  reduce,
}: {
  runtime: React.RefObject<WorldRuntimeState>;
  profile: GpuProfile;
  reduce: boolean;
}) {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const tiltRef = useRef({ rx: 0.04, ry: -0.22, opacity: 0.96 });

  const assets = useMemo(() => {
    const extrudeSettings: THREE.ExtrudeGeometryOptions = {
      depth: 0.24,
      bevelEnabled: true,
      bevelSegments: profile.tier === "high" ? 3 : 2,
      steps: 1,
      bevelSize: 0.024,
      bevelThickness: 0.034,
      curveSegments: 2,
    };

    const parts: ReliefPart[] = monogramContours.map((group) => {
      const shapes = buildShapesFromContours(group.contours);
      const geometry = new THREE.ExtrudeGeometry(shapes, extrudeSettings);
      // Center depth around Z=0 so both front/back bevel faces orbit cleanly around origin
      geometry.translate(0, 0, -0.12);
      geometry.computeVertexNormals();
      const edgesGeometry = new THREE.EdgesGeometry(geometry, 26);
      return {
        tone: group.tone,
        geometry,
        edgesGeometry,
      };
    });

    const champagneMat = new THREE.MeshPhysicalMaterial({
      color: runtime.current.moodPrimary.clone(),
      metalness: 0.94,
      roughness: 0.22,
      clearcoat: 0.55,
      clearcoatRoughness: 0.16,
      anisotropy: profile.isSoftware ? 0 : 0.72,
      anisotropyRotation: Math.PI / 6,
      reflectivity: 0.92,
      envMapIntensity: 1.4,
      emissive: runtime.current.moodSecondary.clone(),
      emissiveIntensity: 0.08,
      transparent: true,
      opacity: 0.96,
    });

    const platinumMat = new THREE.MeshPhysicalMaterial({
      color: runtime.current.platinum.clone(),
      metalness: 0.9,
      roughness: 0.26,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
      reflectivity: 0.9,
      envMapIntensity: 1.32,
      emissive: runtime.current.voidColor.clone(),
      emissiveIntensity: 0.04,
      transparent: true,
      opacity: 0.94,
    });

    const champagneEdgeMat = new THREE.LineBasicMaterial({
      color: runtime.current.champagneSoft.clone(),
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });

    const platinumEdgeMat = new THREE.LineBasicMaterial({
      color: runtime.current.platinum.clone(),
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });

    return {
      parts,
      champagneMat,
      platinumMat,
      champagneEdgeMat,
      platinumEdgeMat,
    };
  }, [profile.isSoftware, profile.tier, runtime]);

  useEffect(() => {
    return () => {
      assets.parts.forEach((part) => {
        part.geometry.dispose();
        part.edgesGeometry.dispose();
      });
      assets.champagneMat.dispose();
      assets.platinumMat.dispose();
      assets.champagneEdgeMat.dispose();
      assets.platinumEdgeMat.dispose();
    };
  }, [assets]);

  useFrame(({ size }, delta) => {
    const group = groupRef.current;
    if (!group) return;
    if (reduce || (typeof document !== "undefined" && document.hidden)) {
      group.visible = runtime.current.scrollProgress < 0.2;
      return;
    }

    const dt = Math.min(delta, 0.05);
    const state = runtime.current;
    const { scrollProgress, smoothPointer, shock, xrayBlend, time: t } = state;

    // Fade and recede gracefully as user scrolls past Chapter 01 into Chapter 02
    const chapterFade = 1 - THREE.MathUtils.smoothstep(scrollProgress, 0.04, 0.2);
    const isVisible = chapterFade > 0.015;
    group.visible = isVisible;
    if (!isVisible) return;

    // Project frustum bounds at depth d=10.8 (well in front of Ch 01 louvers at d=22..28)
    const aspect = size.width / Math.max(size.height, 1);
    const isPortrait = aspect < 0.9;
    const depth = 10.8;
    const halfH = depth * Math.tan(THREE.MathUtils.degToRad(25));
    const halfW = halfH * aspect;

    const scaleFactor =
      (isPortrait ? 0.52 : 1.06) *
      (1 + shock * 0.04) *
      (0.92 + chapterFade * 0.08);
    group.scale.setScalar(scaleFactor);

    // Clear left Hero copy, top nav pill, and bottom proof ledger on both 1280x720 and 390x844
    const baseOffsetX = isPortrait ? halfW * 0.16 : halfW * 0.5;
    const baseOffsetY = isPortrait ? halfH * 0.44 : halfH * 0.08;
    const breatheY = Math.sin(t * 0.55) * 0.11;
    const recedeZ = -depth - (1 - chapterFade) * 6.5 - shock * 0.3;

    group.position.set(
      camera.position.x * 0.42 + baseOffsetX + smoothPointer.x * 0.34,
      camera.position.y * 0.32 + baseOffsetY + breatheY - smoothPointer.y * 0.22,
      camera.position.z + recedeZ,
    );

    // Tactile damped pointer parallax tilt
    const targetRx = 0.04 - smoothPointer.y * 0.16 + Math.sin(t * 0.34) * 0.025;
    const targetRy = -0.24 + smoothPointer.x * 0.24 + Math.cos(t * 0.26) * 0.035;
    tiltRef.current.rx = damp(tiltRef.current.rx, targetRx, dt, 4.2);
    tiltRef.current.ry = damp(tiltRef.current.ry, targetRy, dt, 4.2);
    group.rotation.set(tiltRef.current.rx, tiltRef.current.ry, Math.sin(t * 0.22) * 0.015);

    const mobileAlpha = isPortrait ? 0.44 : 1.0;

    // Sync materials strictly from semantic tokens + X-Ray cyan telemetry blend
    assets.champagneMat.color.copy(state.moodPrimary).lerp(state.cyan, xrayBlend * 0.86);
    assets.champagneMat.emissive.copy(state.moodSecondary).lerp(state.cyanEdge, xrayBlend * 0.85);
    assets.champagneMat.emissiveIntensity = 0.14 + shock * 0.14 + xrayBlend * 0.24;
    assets.champagneMat.opacity = chapterFade * mobileAlpha * THREE.MathUtils.lerp(0.98, 0.24, xrayBlend);

    assets.platinumMat.color.copy(state.platinum).lerp(state.cyan, xrayBlend * 0.72);
    assets.platinumMat.emissive.copy(state.voidColor).lerp(state.cyanEdge, xrayBlend * 0.25);
    assets.platinumMat.opacity = chapterFade * mobileAlpha * THREE.MathUtils.lerp(0.96, 0.2, xrayBlend);

    assets.champagneEdgeMat.color.copy(state.champagneSoft).lerp(state.cyan, xrayBlend * 0.94);
    assets.champagneEdgeMat.opacity = chapterFade * mobileAlpha * THREE.MathUtils.lerp(0.46, 0.88, xrayBlend);

    assets.platinumEdgeMat.color.copy(state.platinum).lerp(state.cyan, xrayBlend * 0.92);
    assets.platinumEdgeMat.opacity = chapterFade * mobileAlpha * THREE.MathUtils.lerp(0.38, 0.78, xrayBlend);
  });

  return (
    <group ref={groupRef} position={[4.45, 0.4, -2.8]}>
      {assets.parts.map((part) => {
        const isChampagne = part.tone === "green";
        return (
          <group key={part.tone}>
            <mesh
              geometry={part.geometry}
              material={isChampagne ? assets.champagneMat : assets.platinumMat}
              renderOrder={10}
            />
            <lineSegments
              geometry={part.edgesGeometry}
              material={isChampagne ? assets.champagneEdgeMat : assets.platinumEdgeMat}
              renderOrder={11}
            />
          </group>
        );
      })}
    </group>
  );
}

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { damp } from "./motion";
import type { GpuProfile } from "./gpuTier";
import { StageReadyBeacon, type WorldRuntimeState } from "./worldRuntime";

/* ============================================================================
   STAGE 3 CHUNK — Atmosphere Engine
   Dense 8-Page Mouse- & Scroll-Reactive Champagne Dust Constellation +
   Composite Multi-Part Floating Obsidian & Glowing-Crystal Monoliths.
   Loaded strictly AFTER Stage 2 (WarpTunnelLayer) draws its first frame.
   ============================================================================ */

const depthDustVertexShader = `
uniform float uTime;
uniform float uScroll;
uniform float uScrollVel;
uniform vec2 uPointer;
uniform vec2 uPointerVel;
uniform float uSpeed;
uniform float uShock;
uniform vec2 uShockPos;
uniform float uAspect;
uniform float uPixelRatio;
attribute float aScale;
attribute float aPhase;
attribute float aTone;
attribute float aLayer;
varying float vTone;
varying float vAlpha;
varying float vEnergy;

void main() {
  vec3 p = position;

  // Continuous infinite Z-space flight synchronized across all 8 chapters (01-08)
  float scrollTravel = uScroll * 52.0 + uTime * (0.36 + aLayer * 0.24);
  p.z = mod(p.z + scrollTravel, 54.0) - 44.0;

  // Organic multi-frequency drift + scroll-velocity spatial stream
  float t = uTime * 0.42 + aPhase;
  p.x += sin(t * 0.92 + p.y * 0.28) * (0.48 + aLayer * 0.24);
  p.y += cos(t * 0.78 + p.x * 0.24) * (0.4 + aLayer * 0.2) + uScrollVel * (1.05 + aLayer * 1.65);
  p.z += abs(uScrollVel) * (1.6 + aLayer * 2.2);

  // Project cursor into each particle's depth plane for dramatic mouse reactivity
  float viewDepth = max(8.0 - p.z, 2.8);
  float planeHalfH = viewDepth * 0.466;
  float planeHalfW = planeHalfH * max(uAspect, 0.6);
  vec2 pointerWorld = vec2(uPointer.x * planeHalfW, -uPointer.y * planeHalfH);

  vec2 toParticle = p.xy - pointerWorld;
  float invRadius = 1.0 / max(planeHalfH * 0.78, 2.2);
  vec2 scaledDist = toParticle * invRadius;
  float dist2 = dot(scaledDist, scaledDist);
  float influence = exp(-dist2 * 0.92);
  float innerCore = exp(-dist2 * 2.6);

  // Orbital vortex swirl + magnetic parting + comet wake + forward Z-surge
  vec2 dir = normalize(toParticle + vec2(0.0001));
  vec2 tangent = vec2(-dir.y, dir.x);
  float swirlStrength = (1.35 + uSpeed * 3.1) * (0.7 + aLayer * 0.85);
  p.xy += tangent * (influence * swirlStrength * 2.15);
  p.xy += dir * (influence * (0.95 + uSpeed * 1.55) - innerCore * 0.42);
  p.xy += uPointerVel * (influence * 5.2);
  p.z += influence * (3.6 + uSpeed * 3.2);

  // Explosive expanding golden click shockwave ripple across all 8 pages
  vec2 shockWorld = vec2(uShockPos.x * planeHalfW, -uShockPos.y * planeHalfH);
  vec2 toShock = p.xy - shockWorld;
  float shockDist = length(toShock) / max(planeHalfH * 0.62, 1.8);
  float shockDelta = (shockDist - (1.0 - uShock) * 4.4) * 2.85;
  float shockRing = exp(-shockDelta * shockDelta) * uShock;
  vec2 shockDir = normalize(toShock + vec2(0.0001));
  p.xy += shockDir * (shockRing * 2.65);
  p.z += shockRing * 4.5;

  // Full-viewport cursor parallax shift across depth layers
  p.x += uPointer.x * (1.85 + aLayer * 1.35);
  p.y -= uPointer.y * (1.35 + aLayer * 0.95);

  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float depth = -mvPosition.z;
  float energy = clamp(influence * (1.05 + uSpeed * 1.15) + shockRing * 1.65 + abs(uScrollVel) * 0.52, 0.0, 2.0);
  float sizeBase = (27.5 * aScale * uPixelRatio) / max(depth, 1.5);
  gl_PointSize = clamp(sizeBase * (1.0 + energy * 1.1), 1.4, 15.5);

  float nearFade = smoothstep(1.1, 4.8, depth);
  float farFade = 1.0 - smoothstep(28.0, 49.0, depth);
  float shimmer = 0.62 + 0.38 * sin(uTime * 1.65 + aPhase * 3.8);
  vTone = aTone;
  vEnergy = energy;
  vAlpha = nearFade * farFade * shimmer * clamp(0.48 + aLayer * 0.24 + energy * 0.72, 0.0, 1.0);
}
`;

const depthDustFragmentShader = `
uniform vec3 uChampagne;
uniform vec3 uBronze;
uniform vec3 uAlabaster;
varying float vTone;
varying float vAlpha;
varying float vEnergy;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d2 = dot(uv, uv);
  if (d2 > 0.25) discard;
  float d = sqrt(d2);
  float core = smoothstep(0.48, 0.015, d);
  float halo = pow(core, 2.25);
  float hotCore = smoothstep(0.18, 0.0, d);
  float starCross = exp(-abs(uv.x) * 24.0) * exp(-abs(uv.y) * 6.5) + exp(-abs(uv.y) * 24.0) * exp(-abs(uv.x) * 6.5);
  float spark = halo + hotCore * 0.32 + starCross * clamp(vEnergy * 0.36, 0.0, 0.48);
  vec3 base = mix(uBronze, uChampagne, vTone);
  vec3 energized = mix(base, uAlabaster, clamp(vEnergy * 0.64 + hotCore * 0.48, 0.0, 0.98));
  gl_FragColor = vec4(energized, clamp(spark * vAlpha, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

type PrismSpec = {
  baseX: number;
  baseY: number;
  baseZ: number;
  scale: number;
  shape: "octa" | "ico";
  bronzeCollar: boolean;
  speedX: number;
  speedY: number;
  speedZ: number;
  phase: number;
  collarTiltX: number;
  collarTiltY: number;
  hasOuterFilament: boolean;
};

const PRISM_SPECS: readonly PrismSpec[] = [
  {
    baseX: -8.2,
    baseY: 2.8,
    baseZ: -5.5,
    scale: 1.05,
    shape: "octa",
    bronzeCollar: false,
    speedX: 0.16,
    speedY: 0.22,
    speedZ: 0.08,
    phase: 0.4,
    collarTiltX: 0.92,
    collarTiltY: 0.35,
    hasOuterFilament: true,
  },
  {
    baseX: 8.6,
    baseY: -3.0,
    baseZ: -4.2,
    scale: 1.3,
    shape: "octa",
    bronzeCollar: false,
    speedX: -0.14,
    speedY: 0.19,
    speedZ: -0.07,
    phase: 1.7,
    collarTiltX: 1.12,
    collarTiltY: -0.42,
    hasOuterFilament: true,
  },
  {
    baseX: -6.9,
    baseY: -3.4,
    baseZ: -11.8,
    scale: 0.94,
    shape: "ico",
    bronzeCollar: true,
    speedX: 0.19,
    speedY: -0.15,
    speedZ: 0.11,
    phase: 2.9,
    collarTiltX: 0.78,
    collarTiltY: 0.58,
    hasOuterFilament: false,
  },
  {
    baseX: 9.4,
    baseY: 3.9,
    baseZ: -15.6,
    scale: 1.18,
    shape: "octa",
    bronzeCollar: false,
    speedX: -0.12,
    speedY: -0.21,
    speedZ: 0.09,
    phase: 4.1,
    collarTiltX: 1.24,
    collarTiltY: 0.22,
    hasOuterFilament: true,
  },
  {
    baseX: -9.8,
    baseY: 0.9,
    baseZ: -21.4,
    scale: 1.24,
    shape: "octa",
    bronzeCollar: false,
    speedX: 0.13,
    speedY: 0.17,
    speedZ: -0.1,
    phase: 5.2,
    collarTiltX: 0.85,
    collarTiltY: -0.5,
    hasOuterFilament: false,
  },
  {
    baseX: 7.8,
    baseY: -1.4,
    baseZ: -27.5,
    scale: 0.98,
    shape: "ico",
    bronzeCollar: true,
    speedX: -0.18,
    speedY: 0.14,
    speedZ: 0.12,
    phase: 0.95,
    collarTiltX: 1.05,
    collarTiltY: 0.44,
    hasOuterFilament: false,
  },
  {
    baseX: -8.3,
    baseY: -4.1,
    baseZ: -33.2,
    scale: 1.14,
    shape: "octa",
    bronzeCollar: false,
    speedX: 0.15,
    speedY: -0.2,
    speedZ: 0.07,
    phase: 3.45,
    collarTiltX: 1.18,
    collarTiltY: -0.32,
    hasOuterFilament: true,
  },
  {
    baseX: 9.0,
    baseY: 3.1,
    baseZ: -38.8,
    scale: 1.08,
    shape: "ico",
    bronzeCollar: true,
    speedX: -0.16,
    speedY: -0.13,
    speedZ: -0.09,
    phase: 2.15,
    collarTiltX: 0.72,
    collarTiltY: 0.62,
    hasOuterFilament: false,
  },
] as const;

export default function AtmosphereEngineLayer({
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
  const dustPointsRef = useRef<THREE.Points>(null);
  const prismRefs = useRef<Array<THREE.Group | null>>([]);
  const coreRefs = useRef<Array<THREE.Group | null>>([]);
  const collarRefs = useRef<Array<THREE.Mesh | null>>([]);

  const dustGeometry = useMemo(() => {
    const count = profile.particleCount;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);
    const tones = new Float32Array(count);
    const layers = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const rx = ((i * 0.754877666) % 1) * 2 - 1;
      const ry = ((i * 0.569840291) % 1) * 2 - 1;
      const rz = (i * 0.430159709) % 1;
      const bucket = i % 5;
      const layer = bucket === 0 ? 1.0 : bucket <= 2 ? 0.55 : 0.18;
      const spreadX = layer > 0.8 ? 19 : layer > 0.4 ? 26 : 34;
      const spreadY = layer > 0.8 ? 12.5 : layer > 0.4 ? 17.5 : 23;
      positions[i * 3] = rx * spreadX;
      positions[i * 3 + 1] = ry * spreadY;
      positions[i * 3 + 2] = -rz * 54 + 6;
      scales[i] =
        (layer > 0.8 ? 0.76 : layer > 0.4 ? 0.54 : 0.38) + ((i * 5.17) % 1) * 1.28;
      phases[i] = ((i * 2.93) % 1) * Math.PI * 2;
      tones[i] = (i * 13.37) % 1;
      layers[i] = layer;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    geom.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geom.setAttribute("aTone", new THREE.BufferAttribute(tones, 1));
    geom.setAttribute("aLayer", new THREE.BufferAttribute(layers, 1));
    return geom;
  }, [profile.particleCount]);

  const dustUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uScrollVel: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uPointerVel: { value: new THREE.Vector2(0, 0) },
      uSpeed: { value: 0 },
      uShock: { value: 0 },
      uShockPos: { value: new THREE.Vector2(0, 0) },
      uAspect: {
        value:
          typeof window !== "undefined"
            ? window.innerWidth / Math.max(window.innerHeight, 1)
            : 1.6,
      },
      uPixelRatio: { value: profile.terrainDpr },
      uChampagne: { value: runtime.current.moodPrimary.clone() },
      uBronze: { value: runtime.current.moodSecondary.clone() },
      uAlabaster: { value: runtime.current.moodHighlight.clone() },
    }),
    [profile.terrainDpr, runtime],
  );

  const prismAssets = useMemo(() => {
    const segs = profile.prismCollarSegments;
    const primary = runtime.current.moodPrimary.clone();
    const secondary = runtime.current.moodSecondary.clone();

    const octaGeo = new THREE.OctahedronGeometry(0.92, 0);
    const icoGeo = new THREE.IcosahedronGeometry(0.84, 0);
    const innerCrystalGeo = new THREE.OctahedronGeometry(0.42, 0);
    const octaEdgesGeo = new THREE.EdgesGeometry(octaGeo);
    const icoEdgesGeo = new THREE.EdgesGeometry(icoGeo);
    const collarGeo = new THREE.TorusGeometry(1.42, 0.018, 10, segs);
    const outerFilamentGeo = new THREE.TorusGeometry(1.74, 0.007, 8, segs);

    const obsidianFacetMat = new THREE.MeshPhysicalMaterial({
      color: "#0A0A0F",
      metalness: 0.88,
      roughness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      reflectivity: 0.92,
      envMapIntensity: 1.35,
      flatShading: true,
      emissive: "#1b1407",
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.88,
    });

    const innerCrystalMat = new THREE.MeshPhysicalMaterial({
      color: primary,
      metalness: 0.72,
      roughness: 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      iridescence: profile.isSoftware ? 0 : 0.35,
      iridescenceIOR: 1.35,
      envMapIntensity: 1.45,
      emissive: primary.clone(),
      emissiveIntensity: 0.45,
    });

    const goldEdgeMat = new THREE.LineBasicMaterial({
      color: primary.clone(),
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
    });

    const goldCollarMat = new THREE.MeshPhysicalMaterial({
      color: primary.clone(),
      metalness: 0.95,
      roughness: 0.16,
      anisotropy: profile.isSoftware ? 0 : 0.8,
      anisotropyRotation: Math.PI / 6,
      envMapIntensity: 1.5,
      emissive: "#5a4315",
      emissiveIntensity: 0.24,
    });

    const bronzeCollarMat = new THREE.MeshPhysicalMaterial({
      color: secondary,
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: profile.isSoftware ? 0 : 0.8,
      anisotropyRotation: Math.PI / 3,
      envMapIntensity: 1.4,
      emissive: "#3c2b0d",
      emissiveIntensity: 0.2,
    });

    const filamentMat = new THREE.MeshBasicMaterial({
      color: primary.clone(),
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });

    return {
      octaGeo,
      icoGeo,
      innerCrystalGeo,
      octaEdgesGeo,
      icoEdgesGeo,
      collarGeo,
      outerFilamentGeo,
      obsidianFacetMat,
      innerCrystalMat,
      goldEdgeMat,
      goldCollarMat,
      bronzeCollarMat,
      filamentMat,
    };
  }, [profile.isSoftware, profile.prismCollarSegments, runtime]);

  useEffect(() => {
    invalidate();
    return () => {
      dustGeometry.dispose();
      prismAssets.octaGeo.dispose();
      prismAssets.icoGeo.dispose();
      prismAssets.innerCrystalGeo.dispose();
      prismAssets.octaEdgesGeo.dispose();
      prismAssets.icoEdgesGeo.dispose();
      prismAssets.collarGeo.dispose();
      prismAssets.outerFilamentGeo.dispose();
      prismAssets.obsidianFacetMat.dispose();
      prismAssets.innerCrystalMat.dispose();
      prismAssets.goldEdgeMat.dispose();
      prismAssets.goldCollarMat.dispose();
      prismAssets.bronzeCollarMat.dispose();
      prismAssets.filamentMat.dispose();
    };
  }, [dustGeometry, prismAssets, invalidate]);

  useFrame(({ gl, size }, delta) => {
    if (reduce) return;
    const dt = Math.min(delta, 0.05);
    const state = runtime.current;
    const {
      time: t,
      scrollProgress,
      scrollVel,
      absScrollVel,
      shock,
      aspectScale,
    } = state;
    const px = state.smoothPointer.x;
    const py = state.smoothPointer.y;

    // 1. Sync particle shader uniforms
    dustUniforms.uTime.value = t;
    dustUniforms.uScroll.value = scrollProgress;
    dustUniforms.uScrollVel.value = scrollVel;
    dustUniforms.uPointer.value.copy(state.smoothPointer);
    dustUniforms.uPointerVel.value.copy(state.smoothVel);
    dustUniforms.uSpeed.value = state.smoothSpeed;
    dustUniforms.uShock.value = shock;
    dustUniforms.uShockPos.value.set(state.shockX, state.shockY);
    dustUniforms.uAspect.value = size.width / Math.max(size.height, 1);
    dustUniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), profile.maxDpr);
    dustUniforms.uChampagne.value.copy(state.moodPrimary);
    dustUniforms.uBronze.value.copy(state.moodSecondary);
    dustUniforms.uAlabaster.value.copy(state.moodHighlight);

    prismAssets.goldEdgeMat.color.copy(state.moodPrimary);
    prismAssets.goldCollarMat.color.copy(state.moodPrimary);
    prismAssets.bronzeCollarMat.color.copy(state.moodSecondary);
    prismAssets.innerCrystalMat.color.copy(state.moodPrimary);
    prismAssets.innerCrystalMat.emissive.copy(state.moodPrimary);
    prismAssets.innerCrystalMat.emissiveIntensity =
      0.42 + Math.min(absScrollVel * 0.22, 0.28) + shock * 0.2;

    if (dustPointsRef.current) {
      dustPointsRef.current.position.set(
        camera.position.x,
        camera.position.y,
        camera.position.z - 8,
      );
    }

    // 2. Animate composite floating obsidian & champagne-crystal monoliths across the corridor
    const zSpan = 46;
    const scrollZ = scrollProgress * 22;

    for (let i = 0; i < PRISM_SPECS.length; i++) {
      const spec = PRISM_SPECS[i]!;
      const group = prismRefs.current[i];
      if (!group) continue;

      const rawRelZ = spec.baseZ + scrollZ + t * 0.16 - camera.position.z;
      const wrappedRelZ =
        ((((rawRelZ + zSpan - 2) % zSpan) + zSpan) % zSpan) - zSpan + 2;
      const targetZ = camera.position.z + wrappedRelZ + shock * 1.45;
      const depthFactor = THREE.MathUtils.clamp((wrappedRelZ + zSpan) / zSpan, 0.25, 1.15);

      const driftX = Math.sin(t * 0.42 + spec.phase) * 0.65;
      const driftY = Math.cos(t * 0.36 + spec.phase * 1.3) * 0.55;

      const targetX =
        camera.position.x * 0.4 +
        spec.baseX * aspectScale +
        driftX +
        px * (1.2 + depthFactor * 0.9);
      const targetY =
        camera.position.y * 0.4 +
        spec.baseY +
        driftY -
        py * (0.9 + depthFactor * 0.65) +
        scrollVel * (1.5 * depthFactor);

      group.position.x = damp(group.position.x, targetX, dt, 3.6);
      group.position.y = damp(group.position.y, targetY, dt, 3.6);
      group.position.z = targetZ;

      const nearClip = 1 - THREE.MathUtils.smoothstep(wrappedRelZ, -2.2, 2.0);
      const farClip = THREE.MathUtils.smoothstep(wrappedRelZ, -zSpan + 2, -zSpan + 10);
      const s =
        spec.scale *
        (0.85 + 0.15 * aspectScale) *
        nearClip *
        farClip *
        (1 + shock * 0.1);
      group.scale.setScalar(Math.max(0.001, s));

      const core = coreRefs.current[i];
      if (core) {
        core.rotation.x = t * spec.speedX + spec.phase + py * 0.45 + scrollVel * 0.28;
        core.rotation.y = t * spec.speedY + spec.phase * 0.7 + px * 0.55 + scrollProgress * 2.8;
        core.rotation.z = t * spec.speedZ;
      }

      const collar = collarRefs.current[i];
      if (collar) {
        collar.rotation.x =
          spec.collarTiltX + Math.sin(t * 0.32 + spec.phase) * 0.16 - py * 0.35;
        collar.rotation.y =
          spec.collarTiltY + t * 0.18 + px * 0.42 - scrollProgress * 1.6;
        collar.rotation.z = t * -0.12 + spec.phase;
      }
    }
  });

  return (
    <>
      <StageReadyBeacon onReady={onReady} />

      {/* Dense 8-Page Mouse- & Scroll-Reactive Atmosphere Dust Constellation */}
      <points ref={dustPointsRef} geometry={dustGeometry} frustumCulled={false}>
        <shaderMaterial
          uniforms={dustUniforms}
          vertexShader={depthDustVertexShader}
          fragmentShader={depthDustFragmentShader}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Composite Multi-Part Floating Obsidian & Glowing-Crystal Monoliths */}
      {PRISM_SPECS.map((spec, idx) => (
        <group
          key={idx}
          ref={(el) => {
            prismRefs.current[idx] = el;
          }}
          position={[spec.baseX, spec.baseY, spec.baseZ]}
        >
          <group
            ref={(el) => {
              coreRefs.current[idx] = el;
            }}
          >
            <mesh
              geometry={spec.shape === "octa" ? prismAssets.octaGeo : prismAssets.icoGeo}
              material={prismAssets.obsidianFacetMat}
            />
            <mesh
              geometry={prismAssets.innerCrystalGeo}
              material={prismAssets.innerCrystalMat}
            />
            <lineSegments
              geometry={
                spec.shape === "octa"
                  ? prismAssets.octaEdgesGeo
                  : prismAssets.icoEdgesGeo
              }
              material={prismAssets.goldEdgeMat}
            />
          </group>

          <mesh
            ref={(el) => {
              collarRefs.current[idx] = el;
            }}
            geometry={prismAssets.collarGeo}
            material={
              spec.bronzeCollar ? prismAssets.bronzeCollarMat : prismAssets.goldCollarMat
            }
            rotation={[spec.collarTiltX, spec.collarTiltY, 0]}
          />

          {spec.hasOuterFilament && (
            <mesh
              geometry={prismAssets.outerFilamentGeo}
              material={prismAssets.filamentMat}
              rotation={[spec.collarTiltX + 0.45, -spec.collarTiltY, 0.3]}
            />
          )}
        </group>
      ))}
    </>
  );
}

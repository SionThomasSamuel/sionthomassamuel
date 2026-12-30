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

const _cyanTelemetry = new THREE.Color("#38E1F5");
const _cageAccent = new THREE.Color();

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
uniform float uXray;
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

  // Project cursor into each particle's depth plane for crisp magnetic force-field reactivity
  float viewDepth = max(8.0 - p.z, 2.8);
  float planeHalfH = viewDepth * 0.466;
  float planeHalfW = planeHalfH * max(uAspect, 0.6);
  vec2 pointerWorld = vec2(uPointer.x * planeHalfW, -uPointer.y * planeHalfH);

  vec2 toParticle = p.xy - pointerWorld;
  float invRadius = 1.0 / max(planeHalfH * 0.72, 2.0);
  vec2 scaledDist = toParticle * invRadius;
  float dist2 = dot(scaledDist, scaledDist);
  float influence = exp(-dist2 * 1.08);
  float innerCore = exp(-dist2 * 3.1);

  // Sharper force-field vortex swirl + magnetic parting + comet wake + Z-surge
  vec2 dir = normalize(toParticle + vec2(0.0001));
  vec2 tangent = vec2(-dir.y, dir.x);
  float swirlStrength = (2.35 + uSpeed * 4.5) * (0.85 + aLayer * 0.96);
  p.xy += tangent * (influence * swirlStrength * 2.65);
  p.xy += dir * (influence * (1.45 + uSpeed * 2.1) - innerCore * 0.72);
  p.xy += uPointerVel * (influence * 6.8);
  p.z += influence * (4.8 + uSpeed * 4.0);

  // Explosive expanding click shockwave impulse ripple across all 8 chapters
  vec2 shockWorld = vec2(uShockPos.x * planeHalfW, -uShockPos.y * planeHalfH);
  vec2 toShock = p.xy - shockWorld;
  float shockDist = length(toShock) / max(planeHalfH * 0.55, 1.55);
  float shockDelta = (shockDist - (1.0 - uShock) * 5.2) * 3.15;
  float shockRing = exp(-shockDelta * shockDelta) * uShock;
  vec2 shockDir = normalize(toShock + vec2(0.0001));
  p.xy += shockDir * (shockRing * 3.9);
  p.z += shockRing * 5.8;

  // Full-viewport cursor parallax shift across depth layers
  p.x += uPointer.x * (2.15 + aLayer * 1.45);
  p.y -= uPointer.y * (1.55 + aLayer * 1.05);

  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  vec4 clipPos = projectionMatrix * mvPosition;
  gl_Position = clipPos;
  vec2 ndc = clipPos.xy / max(clipPos.w, 0.0001);

  // Carve velvety editorial negative space behind Hero's left reading column in Ch 01
  float heroPhase = 1.0 - smoothstep(0.05, 0.16, uScroll);
  float leftZone = (1.0 - smoothstep(-0.85, 0.25, ndc.x)) * smoothstep(-0.55, 0.25, ndc.y);
  float heroCalm = 1.0 - heroPhase * leftZone * (0.72 + uXray * 0.14);

  float depth = -mvPosition.z;
  float energy = clamp(influence * (1.45 + uSpeed * 1.35) + shockRing * 2.25 + abs(uScrollVel) * 0.65 + uXray * 0.36, 0.0, 2.5);
  float sizeBase = (24.0 * aScale * uPixelRatio) / max(depth, 1.5);
  gl_PointSize = clamp(sizeBase * (1.0 + energy * 0.9) * (0.55 + heroCalm * 0.45), 1.2, 13.5);

  float nearFade = smoothstep(1.0, 4.4, depth);
  float farFade = 1.0 - smoothstep(28.0, 50.0, depth);
  float shimmer = 0.65 + 0.35 * sin(uTime * 1.7 + aPhase * 3.8);
  vTone = aTone;
  vEnergy = energy;
  vAlpha = nearFade * farFade * shimmer * clamp(0.36 + aLayer * 0.16 + energy * 0.48, 0.0, 0.85) * heroCalm;
}
`;

const depthDustFragmentShader = `
uniform vec3 uChampagne;
uniform vec3 uBronze;
uniform vec3 uAlabaster;
uniform vec3 uCyan;
uniform float uXray;
varying float vTone;
varying float vAlpha;
varying float vEnergy;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d2 = dot(uv, uv);
  if (d2 > 0.25) discard;
  float d = sqrt(d2);
  float core = smoothstep(0.48, 0.015, d);
  float halo = pow(max(core, 0.0001), 2.0);
  float hotCore = smoothstep(0.22, 0.0, d);
  float starCross = exp(-abs(uv.x) * 22.0) * exp(-abs(uv.y) * 5.8) + exp(-abs(uv.y) * 22.0) * exp(-abs(uv.x) * 5.8);
  float spark = halo + hotCore * 0.44 + starCross * clamp(vEnergy * 0.46, 0.0, 0.64);
  vec3 warmBase = mix(uBronze, uChampagne, vTone);
  vec3 base = mix(warmBase, uCyan, clamp(uXray * 0.92 + step(0.72, vTone) * 0.28 * (1.0 - uXray), 0.0, 0.96));
  vec3 energized = mix(base, uAlabaster, clamp(vEnergy * 0.64 + hotCore * 0.52, 0.0, 0.98));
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
  bronzeCage: boolean;
  speedX: number;
  speedY: number;
  speedZ: number;
  phase: number;
  cageTiltX: number;
  cageTiltY: number;
  hasOuterCage: boolean;
};

// Framed aggressively along RIGHT flank, LOWER horizon, and FAR edges so Hero's left reading plane stays museum-clean
const PRISM_SPECS: readonly PrismSpec[] = [
  {
    baseX: 8.8,
    baseY: 3.1,
    baseZ: -5.8,
    scale: 1.18,
    shape: "octa",
    bronzeCage: false,
    speedX: 0.16,
    speedY: 0.22,
    speedZ: 0.08,
    phase: 0.4,
    cageTiltX: 0.92,
    cageTiltY: 0.35,
    hasOuterCage: true,
  },
  {
    baseX: 9.2,
    baseY: -3.2,
    baseZ: -4.4,
    scale: 1.36,
    shape: "octa",
    bronzeCage: false,
    speedX: -0.14,
    speedY: 0.19,
    speedZ: -0.07,
    phase: 1.7,
    cageTiltX: 1.12,
    cageTiltY: -0.42,
    hasOuterCage: true,
  },
  {
    baseX: -6.4,
    baseY: -5.2,
    baseZ: -12.6,
    scale: 0.92,
    shape: "ico",
    bronzeCage: true,
    speedX: 0.19,
    speedY: -0.15,
    speedZ: 0.11,
    phase: 2.9,
    cageTiltX: 0.78,
    cageTiltY: 0.58,
    hasOuterCage: false,
  },
  {
    baseX: 10.2,
    baseY: 4.1,
    baseZ: -15.6,
    scale: 1.24,
    shape: "octa",
    bronzeCage: false,
    speedX: -0.12,
    speedY: -0.21,
    speedZ: 0.09,
    phase: 4.1,
    cageTiltX: 1.24,
    cageTiltY: 0.22,
    hasOuterCage: true,
  },
  {
    baseX: -11.4,
    baseY: -3.8,
    baseZ: -21.8,
    scale: 1.16,
    shape: "octa",
    bronzeCage: false,
    speedX: 0.13,
    speedY: 0.17,
    speedZ: -0.1,
    phase: 5.2,
    cageTiltX: 0.85,
    cageTiltY: -0.5,
    hasOuterCage: false,
  },
  {
    baseX: 8.2,
    baseY: -1.8,
    baseZ: -27.5,
    scale: 1.06,
    shape: "ico",
    bronzeCage: true,
    speedX: -0.18,
    speedY: 0.14,
    speedZ: 0.12,
    phase: 0.95,
    cageTiltX: 1.05,
    cageTiltY: 0.44,
    hasOuterCage: false,
  },
  {
    baseX: -9.8,
    baseY: -4.8,
    baseZ: -33.2,
    scale: 1.14,
    shape: "octa",
    bronzeCage: false,
    speedX: 0.15,
    speedY: -0.2,
    speedZ: 0.07,
    phase: 3.45,
    cageTiltX: 1.18,
    cageTiltY: -0.32,
    hasOuterCage: true,
  },
  {
    baseX: 9.4,
    baseY: 3.3,
    baseZ: -38.8,
    scale: 1.12,
    shape: "ico",
    bronzeCage: true,
    speedX: -0.16,
    speedY: -0.13,
    speedZ: -0.09,
    phase: 2.15,
    cageTiltX: 0.72,
    cageTiltY: 0.62,
    hasOuterCage: false,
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
  const cageRefs = useRef<Array<THREE.LineSegments | null>>([]);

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
      uPixelRatio: { value: Math.min(profile.terrainDpr, 1.5) },
      uXray: { value: 0 },
      uChampagne: { value: runtime.current.moodPrimary.clone() },
      uBronze: { value: runtime.current.moodSecondary.clone() },
      uAlabaster: { value: runtime.current.moodHighlight.clone() },
      uCyan: { value: new THREE.Color("#38E1F5") },
    }),
    [profile.terrainDpr, runtime],
  );

  const prismAssets = useMemo(() => {
    const primary = runtime.current.moodPrimary.clone();
    const secondary = runtime.current.moodSecondary.clone();

    const octaGeo = new THREE.OctahedronGeometry(0.92, 0);
    const icoGeo = new THREE.IcosahedronGeometry(0.84, 0);
    const innerCrystalGeo = new THREE.OctahedronGeometry(0.42, 0);
    const octaEdgesGeo = new THREE.EdgesGeometry(octaGeo);
    const icoEdgesGeo = new THREE.EdgesGeometry(icoGeo);

    // Chamfered architectural wireframe polyhedral shells (strictly zero circular TorusGeometry rings)
    const cageSourceInner = new THREE.OctahedronGeometry(1.38, 0);
    const cageSourceOuter = new THREE.DodecahedronGeometry(1.62, 0);
    const innerCageEdgesGeo = new THREE.EdgesGeometry(cageSourceInner);
    const outerCageEdgesGeo = new THREE.EdgesGeometry(cageSourceOuter);
    cageSourceInner.dispose();
    cageSourceOuter.dispose();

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

    const primaryCageMat = new THREE.LineBasicMaterial({
      color: primary.clone(),
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const bronzeCageMat = new THREE.LineBasicMaterial({
      color: secondary.clone(),
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const outerCageMat = new THREE.LineBasicMaterial({
      color: primary.clone(),
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      octaGeo,
      icoGeo,
      innerCrystalGeo,
      octaEdgesGeo,
      icoEdgesGeo,
      innerCageEdgesGeo,
      outerCageEdgesGeo,
      obsidianFacetMat,
      innerCrystalMat,
      goldEdgeMat,
      primaryCageMat,
      bronzeCageMat,
      outerCageMat,
    };
  }, [profile.isSoftware, runtime]);

  useEffect(() => {
    invalidate();
    return () => {
      dustGeometry.dispose();
      prismAssets.octaGeo.dispose();
      prismAssets.icoGeo.dispose();
      prismAssets.innerCrystalGeo.dispose();
      prismAssets.octaEdgesGeo.dispose();
      prismAssets.icoEdgesGeo.dispose();
      prismAssets.innerCageEdgesGeo.dispose();
      prismAssets.outerCageEdgesGeo.dispose();
      prismAssets.obsidianFacetMat.dispose();
      prismAssets.innerCrystalMat.dispose();
      prismAssets.goldEdgeMat.dispose();
      prismAssets.primaryCageMat.dispose();
      prismAssets.bronzeCageMat.dispose();
      prismAssets.outerCageMat.dispose();
    };
  }, [dustGeometry, prismAssets, invalidate]);

  useFrame(({ gl, size }, delta) => {
    if (reduce || (typeof document !== "undefined" && document.hidden)) return;
    const dt = Math.min(delta, 0.05);
    const state = runtime.current;
    const {
      time: t,
      scrollProgress,
      scrollVel,
      absScrollVel,
      shock,
      aspectScale,
      xrayBlend,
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
    dustUniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), profile.maxDpr, 1.5);
    dustUniforms.uXray.value = xrayBlend;
    dustUniforms.uChampagne.value.copy(state.moodPrimary);
    dustUniforms.uBronze.value.copy(state.moodSecondary);
    dustUniforms.uAlabaster.value.copy(state.moodHighlight);

    _cageAccent.copy(state.moodPrimary).lerp(_cyanTelemetry, xrayBlend * 0.94);
    prismAssets.goldEdgeMat.color.copy(_cageAccent);
    prismAssets.goldEdgeMat.opacity = 0.44 + xrayBlend * 0.34;
    prismAssets.primaryCageMat.color.copy(_cageAccent);
    prismAssets.primaryCageMat.opacity = 0.28 + xrayBlend * 0.36 + shock * 0.14;
    prismAssets.bronzeCageMat.color.copy(state.moodSecondary).lerp(_cyanTelemetry, xrayBlend * 0.85);
    prismAssets.bronzeCageMat.opacity = 0.24 + xrayBlend * 0.34;
    prismAssets.outerCageMat.color.copy(_cageAccent);
    prismAssets.outerCageMat.opacity = 0.16 + xrayBlend * 0.32 + Math.min(absScrollVel * 0.12, 0.18);

    prismAssets.obsidianFacetMat.opacity = THREE.MathUtils.lerp(0.58, 0.14, xrayBlend);
    prismAssets.innerCrystalMat.color.copy(_cageAccent);
    prismAssets.innerCrystalMat.emissive.copy(_cageAccent);
    prismAssets.innerCrystalMat.emissiveIntensity =
      0.38 + Math.min(absScrollVel * 0.22, 0.28) + shock * 0.26 + xrayBlend * 0.34;

    if (dustPointsRef.current) {
      dustPointsRef.current.position.set(
        camera.position.x,
        camera.position.y,
        camera.position.z - 8,
      );
    }

    // 2. Animate composite floating obsidian & architectural wireframe monoliths across the corridor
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
        (1 + shock * 0.12);
      group.scale.setScalar(Math.max(0.001, s));

      const core = coreRefs.current[i];
      if (core) {
        core.rotation.x = t * spec.speedX + spec.phase + py * 0.45 + scrollVel * 0.28;
        core.rotation.y = t * spec.speedY + spec.phase * 0.7 + px * 0.55 + scrollProgress * 2.8;
        core.rotation.z = t * spec.speedZ;
      }

      const cage = cageRefs.current[i];
      if (cage) {
        cage.rotation.x =
          spec.cageTiltX + Math.sin(t * 0.28 + spec.phase) * 0.18 - py * 0.35;
        cage.rotation.y =
          spec.cageTiltY - t * 0.14 + px * 0.42 - scrollProgress * 1.4;
        cage.rotation.z = t * 0.1 + spec.phase;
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

      {/* Composite Multi-Part Floating Obsidian & Chamfered Architectural Polyhedron Monoliths */}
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

          <lineSegments
            ref={(el) => {
              cageRefs.current[idx] = el;
            }}
            geometry={prismAssets.innerCageEdgesGeo}
            material={
              spec.bronzeCage ? prismAssets.bronzeCageMat : prismAssets.primaryCageMat
            }
            rotation={[spec.cageTiltX, spec.cageTiltY, 0]}
          />

          {spec.hasOuterCage && (
            <lineSegments
              geometry={prismAssets.outerCageEdgesGeo}
              material={prismAssets.outerCageMat}
              rotation={[spec.cageTiltX + 0.48, -spec.cageTiltY, 0.34]}
            />
          )}
        </group>
      ))}
    </>
  );
}

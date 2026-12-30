import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { GpuProfile } from "./gpuTier";
import { damp } from "./motion";
import { StageReadyBeacon, type WorldRuntimeState } from "./worldRuntime";

/* ============================================================================
   STAGE 3 CHUNK — Atmosphere Engine
   Serene depth-stratified bokeh dust constellation + chamfered polyhedral
   obsidian monoliths (strictly zero TorusGeometry / circular rings).
   Loaded strictly AFTER Stage 2 (WarpTunnelLayer) draws its first frame.
   ============================================================================ */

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

  // Continuous infinite Z-space drift synchronized across Chapters 01–08
  float scrollTravel = uScroll * 50.0 + uTime * (0.3 + aLayer * 0.2);
  p.z = mod(p.z + scrollTravel, 54.0) - 44.0;

  // Serene multi-frequency drift + scroll-velocity stream
  float t = uTime * 0.36 + aPhase;
  p.x += sin(t * 0.88 + p.y * 0.26) * (0.44 + aLayer * 0.2);
  p.y += cos(t * 0.72 + p.x * 0.22) * (0.36 + aLayer * 0.18) + uScrollVel * (0.9 + aLayer * 1.45);
  p.z += abs(uScrollVel) * (1.35 + aLayer * 1.85);

  // Project cursor into particle depth plane for subtle magnetic parting
  float viewDepth = max(8.0 - p.z, 2.8);
  float planeHalfH = viewDepth * 0.466;
  float planeHalfW = planeHalfH * max(uAspect, 0.6);
  vec2 pointerWorld = vec2(uPointer.x * planeHalfW, -uPointer.y * planeHalfH);

  vec2 toParticle = p.xy - pointerWorld;
  float invRadius = 1.0 / max(planeHalfH * 0.72, 2.0);
  vec2 scaledDist = toParticle * invRadius;
  float dist2 = dot(scaledDist, scaledDist);
  float influence = exp(-dist2 * 1.15);
  float innerCore = exp(-dist2 * 3.2);

  vec2 dir = normalize(toParticle + vec2(0.0001));
  vec2 tangent = vec2(-dir.y, dir.x);
  float swirlStrength = (1.85 + uSpeed * 3.8) * (0.8 + aLayer * 0.88);
  p.xy += tangent * (influence * swirlStrength * 2.2);
  p.xy += dir * (influence * (1.2 + uSpeed * 1.8) - innerCore * 0.6);
  p.xy += uPointerVel * (influence * 5.6);
  p.z += influence * (3.8 + uSpeed * 3.2);

  // Expanding click shockwave ripple
  vec2 shockWorld = vec2(uShockPos.x * planeHalfW, -uShockPos.y * planeHalfH);
  vec2 toShock = p.xy - shockWorld;
  float shockDist = length(toShock) / max(planeHalfH * 0.55, 1.55);
  float shockDelta = (shockDist - (1.0 - uShock) * 5.0) * 3.1;
  float shockRing = exp(-shockDelta * shockDelta) * uShock;
  vec2 shockDir = normalize(toShock + vec2(0.0001));
  p.xy += shockDir * (shockRing * 3.2);
  p.z += shockRing * 4.8;

  // Full-viewport parallax shift across depth layers
  p.x += uPointer.x * (1.85 + aLayer * 1.25);
  p.y -= uPointer.y * (1.35 + aLayer * 0.9);

  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  vec4 clipPos = projectionMatrix * mvPosition;
  gl_Position = clipPos;
  vec2 ndc = clipPos.xy / max(clipPos.w, 0.0001);

  // Preserve calm editorial negative space behind Hero's left reading column in Ch 01
  float heroPhase = 1.0 - smoothstep(0.05, 0.16, uScroll);
  float leftZone = (1.0 - smoothstep(-0.85, 0.25, ndc.x)) * smoothstep(-0.55, 0.25, ndc.y);
  float heroCalm = 1.0 - heroPhase * leftZone * (0.76 + uXray * 0.12);

  float depth = -mvPosition.z;
  float energy = clamp(influence * (1.2 + uSpeed * 1.1) + shockRing * 1.8 + abs(uScrollVel) * 0.5 + uXray * 0.3, 0.0, 2.2);
  float sizeBase = (21.0 * aScale * uPixelRatio) / max(depth, 1.5);
  gl_PointSize = clamp(sizeBase * (1.0 + energy * 0.72) * (0.55 + heroCalm * 0.45), 1.1, 11.5);

  float nearFade = smoothstep(1.2, 4.8, depth);
  float farFade = 1.0 - smoothstep(28.0, 50.0, depth);
  float shimmer = 0.68 + 0.32 * sin(uTime * 1.45 + aPhase * 3.4);
  vTone = aTone;
  vEnergy = energy;
  vAlpha = nearFade * farFade * shimmer * clamp(0.32 + aLayer * 0.15 + energy * 0.4, 0.0, 0.78) * heroCalm;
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
  // Soft cinema bokeh disc + gentle inner core (eliminates noisy laser star spikes)
  float disc = smoothstep(0.49, 0.06, d);
  float halo = pow(max(disc, 0.0001), 2.1);
  float hotCore = smoothstep(0.24, 0.0, d);
  float spark = halo * 0.85 + hotCore * 0.38;

  vec3 warmBase = mix(uBronze, uChampagne, vTone);
  vec3 base = mix(warmBase, uCyan, clamp(uXray * 0.92 + step(0.78, vTone) * 0.2 * (1.0 - uXray), 0.0, 0.96));
  vec3 energized = mix(base, uAlabaster, clamp(vEnergy * 0.55 + hotCore * 0.45, 0.0, 0.95));
  gl_FragColor = vec4(energized, clamp(spark * vAlpha, 0.0, 0.95));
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

// Positioned along outer flanks & horizon so editorial typography planes remain museum-clean
const PRISM_SPECS: readonly PrismSpec[] = [
  { baseX: 10.6, baseY: 2.3, baseZ: -11.4, scale: 0.96, shape: "octa", bronzeCage: false, speedX: 0.14, speedY: 0.2, speedZ: 0.07, phase: 0.4, cageTiltX: 0.92, cageTiltY: 0.35, hasOuterCage: true },
  { baseX: 10.8, baseY: -3.4, baseZ: -10.2, scale: 1.08, shape: "octa", bronzeCage: false, speedX: -0.12, speedY: 0.17, speedZ: -0.06, phase: 1.7, cageTiltX: 1.12, cageTiltY: -0.42, hasOuterCage: true },
  { baseX: -6.8, baseY: -5.2, baseZ: -12.8, scale: 0.9, shape: "ico", bronzeCage: true, speedX: 0.17, speedY: -0.13, speedZ: 0.1, phase: 2.9, cageTiltX: 0.78, cageTiltY: 0.58, hasOuterCage: false },
  { baseX: 10.4, baseY: 4.1, baseZ: -15.8, scale: 1.2, shape: "octa", bronzeCage: false, speedX: -0.11, speedY: -0.18, speedZ: 0.08, phase: 4.1, cageTiltX: 1.24, cageTiltY: 0.22, hasOuterCage: true },
  { baseX: -11.4, baseY: -3.8, baseZ: -21.8, scale: 1.14, shape: "octa", bronzeCage: false, speedX: 0.12, speedY: 0.15, speedZ: -0.09, phase: 5.2, cageTiltX: 0.85, cageTiltY: -0.5, hasOuterCage: false },
  { baseX: 8.4, baseY: -1.8, baseZ: -27.5, scale: 1.04, shape: "ico", bronzeCage: true, speedX: -0.16, speedY: 0.12, speedZ: 0.1, phase: 0.95, cageTiltX: 1.05, cageTiltY: 0.44, hasOuterCage: false },
  { baseX: -9.8, baseY: -4.8, baseZ: -33.2, scale: 1.12, shape: "octa", bronzeCage: false, speedX: 0.13, speedY: -0.18, speedZ: 0.06, phase: 3.45, cageTiltX: 1.18, cageTiltY: -0.32, hasOuterCage: true },
  { baseX: 9.4, baseY: 3.3, baseZ: -38.8, scale: 1.1, shape: "ico", bronzeCage: true, speedX: -0.14, speedY: -0.11, speedZ: -0.08, phase: 2.15, cageTiltX: 0.72, cageTiltY: 0.62, hasOuterCage: false },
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

  const dustAssets = useMemo(() => {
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
        (layer > 0.8 ? 0.72 : layer > 0.4 ? 0.52 : 0.36) + ((i * 5.17) % 1) * 1.18;
      phases[i] = ((i * 2.93) % 1) * Math.PI * 2;
      tones[i] = (i * 13.37) % 1;
      layers[i] = layer;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute("aTone", new THREE.BufferAttribute(tones, 1));
    geometry.setAttribute("aLayer", new THREE.BufferAttribute(layers, 1));

    const uniforms = {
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
      uCyan: { value: runtime.current.cyan.clone() },
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: depthDustVertexShader,
      fragmentShader: depthDustFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { geometry, material, uniforms };
  }, [profile.particleCount, profile.terrainDpr, runtime]);

  const prismAssets = useMemo(() => {
    const primary = runtime.current.moodPrimary.clone();
    const secondary = runtime.current.moodSecondary.clone();

    const octaGeo = new THREE.OctahedronGeometry(0.92, 0);
    const icoGeo = new THREE.IcosahedronGeometry(0.84, 0);
    const innerCrystalGeo = new THREE.OctahedronGeometry(0.4, 0);
    const octaEdgesGeo = new THREE.EdgesGeometry(octaGeo);
    const icoEdgesGeo = new THREE.EdgesGeometry(icoGeo);

    // Strictly polyhedral wireframe shells (zero circular TorusGeometry rings)
    const cageSourceInner = new THREE.OctahedronGeometry(1.36, 0);
    const cageSourceOuter = new THREE.DodecahedronGeometry(1.6, 0);
    const innerCageEdgesGeo = new THREE.EdgesGeometry(cageSourceInner);
    const outerCageEdgesGeo = new THREE.EdgesGeometry(cageSourceOuter);
    cageSourceInner.dispose();
    cageSourceOuter.dispose();

    const obsidianFacetMat = new THREE.MeshPhysicalMaterial({
      color: runtime.current.voidColor.clone().lerp(runtime.current.surfaceColor, 0.72),
      metalness: 0.9,
      roughness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.14,
      reflectivity: 0.92,
      envMapIntensity: 1.35,
      flatShading: true,
      emissive: secondary.clone(),
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.84,
    });

    const innerCrystalMat = new THREE.MeshPhysicalMaterial({
      color: primary.clone(),
      metalness: 0.74,
      roughness: 0.16,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      iridescence: profile.isSoftware ? 0 : 0.32,
      iridescenceIOR: 1.35,
      envMapIntensity: 1.4,
      emissive: primary.clone(),
      emissiveIntensity: 0.4,
    });

    const goldEdgeMat = new THREE.LineBasicMaterial({
      color: primary.clone(),
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });

    const primaryCageMat = new THREE.LineBasicMaterial({
      color: primary.clone(),
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const bronzeCageMat = new THREE.LineBasicMaterial({
      color: secondary.clone(),
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const outerCageMat = new THREE.LineBasicMaterial({
      color: primary.clone(),
      transparent: true,
      opacity: 0.2,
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
      dustAssets.geometry.dispose();
      dustAssets.material.dispose();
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
  }, [dustAssets, prismAssets, invalidate]);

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

    const u = dustAssets.uniforms;
    u.uTime.value = t;
    u.uScroll.value = scrollProgress;
    u.uScrollVel.value = scrollVel;
    u.uPointer.value.copy(state.smoothPointer);
    u.uPointerVel.value.copy(state.smoothVel);
    u.uSpeed.value = state.smoothSpeed;
    u.uShock.value = shock;
    u.uShockPos.value.set(state.shockX, state.shockY);
    u.uAspect.value = size.width / Math.max(size.height, 1);
    u.uPixelRatio.value = Math.min(gl.getPixelRatio(), profile.maxDpr, 1.5);
    u.uXray.value = xrayBlend;
    u.uChampagne.value.copy(state.moodPrimary);
    u.uBronze.value.copy(state.moodSecondary);
    u.uAlabaster.value.copy(state.moodHighlight);
    u.uCyan.value.copy(state.cyan);

    _cageAccent.copy(state.moodPrimary).lerp(state.cyan, xrayBlend * 0.94);
    prismAssets.goldEdgeMat.color.copy(_cageAccent);
    prismAssets.goldEdgeMat.opacity = 0.4 + xrayBlend * 0.36;
    prismAssets.primaryCageMat.color.copy(_cageAccent);
    prismAssets.primaryCageMat.opacity = 0.24 + xrayBlend * 0.36 + shock * 0.12;
    prismAssets.bronzeCageMat.color.copy(state.moodSecondary).lerp(state.cyan, xrayBlend * 0.85);
    prismAssets.bronzeCageMat.opacity = 0.22 + xrayBlend * 0.32;
    prismAssets.outerCageMat.color.copy(_cageAccent);
    prismAssets.outerCageMat.opacity = 0.14 + xrayBlend * 0.3 + Math.min(absScrollVel * 0.1, 0.16);

    prismAssets.obsidianFacetMat.color.copy(state.voidColor).lerp(state.surfaceColor, 0.72);
    prismAssets.obsidianFacetMat.emissive.copy(state.moodSecondary).lerp(state.cyanEdge, xrayBlend * 0.7);
    prismAssets.obsidianFacetMat.opacity = THREE.MathUtils.lerp(0.56, 0.14, xrayBlend);
    prismAssets.innerCrystalMat.color.copy(_cageAccent);
    prismAssets.innerCrystalMat.emissive.copy(_cageAccent);
    prismAssets.innerCrystalMat.emissiveIntensity =
      0.34 + Math.min(absScrollVel * 0.2, 0.24) + shock * 0.22 + xrayBlend * 0.32;

    if (dustPointsRef.current) {
      dustPointsRef.current.position.set(
        camera.position.x,
        camera.position.y,
        camera.position.z - 8,
      );
    }

    const zSpan = 46;
    const scrollZ = scrollProgress * 22;

    for (let i = 0; i < PRISM_SPECS.length; i++) {
      const spec = PRISM_SPECS[i]!;
      const group = prismRefs.current[i];
      if (!group) continue;

      const rawRelZ = spec.baseZ + scrollZ + t * 0.14 - camera.position.z;
      const wrappedRelZ =
        ((((rawRelZ + zSpan - 2) % zSpan) + zSpan) % zSpan) - zSpan + 2;
      const targetZ = camera.position.z + wrappedRelZ + shock * 1.25;
      const depthFactor = THREE.MathUtils.clamp((wrappedRelZ + zSpan) / zSpan, 0.25, 1.15);

      const driftX = Math.sin(t * 0.38 + spec.phase) * 0.58;
      const driftY = Math.cos(t * 0.32 + spec.phase * 1.3) * 0.48;

      const targetX =
        camera.position.x * 0.4 +
        spec.baseX * aspectScale +
        driftX +
        px * (1.0 + depthFactor * 0.8);
      const targetY =
        camera.position.y * 0.4 +
        spec.baseY +
        driftY -
        py * (0.8 + depthFactor * 0.55) +
        scrollVel * (1.35 * depthFactor);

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
        core.rotation.x = t * spec.speedX + spec.phase + py * 0.4 + scrollVel * 0.24;
        core.rotation.y = t * spec.speedY + spec.phase * 0.7 + px * 0.5 + scrollProgress * 2.4;
        core.rotation.z = t * spec.speedZ;
      }

      const cage = cageRefs.current[i];
      if (cage) {
        cage.rotation.x =
          spec.cageTiltX + Math.sin(t * 0.26 + spec.phase) * 0.16 - py * 0.3;
        cage.rotation.y =
          spec.cageTiltY - t * 0.12 + px * 0.38 - scrollProgress * 1.2;
        cage.rotation.z = t * 0.08 + spec.phase;
      }
    }
  });

  return (
    <>
      <StageReadyBeacon onReady={onReady} />

      <points
        ref={dustPointsRef}
        geometry={dustAssets.geometry}
        material={dustAssets.material}
        frustumCulled={false}
      />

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

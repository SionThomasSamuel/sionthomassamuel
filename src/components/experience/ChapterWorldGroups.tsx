import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { GpuProfile } from "./gpuTier";
import { damp } from "./motion";
import type { ResonancePulseState } from "./VelocityPostFx";
import type { WorldRuntimeState } from "./worldRuntime";

/* ============================================================================
   UNIFIED SCULPTURAL GPU LOUVRE RIBBON FIELD — THE OBSIDIAN MONOGRAPH
   Single InstancedMesh sculpture (high: 260, medium: 160, low: 90) morphing
   seamlessly across Chapters 01–08 entirely on the GPU via custom GLSL shaders:
     - Ch 01 (home):         Obsidian light horizon framing the traced STS relief
     - Ch 02 (about):        Flowing diagonal champagne-bronze cascade
     - Ch 03–04 (ach/oly):   Ascending harmonic architectural podium terraces
     - Ch 05 (chess):        8x8 brutalist amphitheater + 4 knight-tour arcs
     - Ch 06 (leadership):   Poised outer obsidian gallery framing DOM monolith
     - Ch 07–08 (bey/proj):  Symmetrical infinity light aperture toward finale
   All colors derive from semantic CSS tokens in linear space; normals account
   for non-uniform blade scaling. Zero TorusGeometry/circular rings.
   ============================================================================ */

const louvreVertexShader = `
attribute vec4 aSeed; // x: u[0..1], y: row[0..1], z: col[0..1], w: hash[0..1]
attribute float aIndex;

uniform float uTime;
uniform float uMorph;       // Smoothly damped [0..7] chapter morph coordinate
uniform float uLeadership;  // Smoothly damped [0..3] active leadership face index
uniform float uAspect;
uniform float uScrollVel;
uniform float uShock;
uniform float uResonance;
uniform vec2 uPointer;
uniform vec2 uPointerVel;
uniform float uXray;

varying vec3 vNormalView;
varying vec3 vTangentView;
varying vec3 vViewPos;
varying vec3 vWorldPos;
varying vec2 vBladeUv;
varying float vAccent;
varying float vEdgeEnergy;
varying float vFogDepth;
varying float vReadDim;

mat3 eulerMat(float rx, float ry, float rz) {
  float cx = cos(rx);
  float sx = sin(rx);
  float cy = cos(ry);
  float sy = sin(ry);
  float cz = cos(rz);
  float sz = sin(rz);
  mat3 mx = mat3(1.0, 0.0, 0.0,  0.0, cx, sx,  0.0, -sx, cx);
  mat3 my = mat3(cy, 0.0, -sy,  0.0, 1.0, 0.0,  sy, 0.0, cy);
  mat3 mz = mat3(cz, sz, 0.0,  -sz, cz, 0.0,  0.0, 0.0, 1.0);
  return mz * my * mx;
}

void main() {
  float u = aSeed.x;
  float row = aSeed.y;
  float col = aSeed.z;
  float rnd = aSeed.w;
  float side = mod(aIndex, 2.0) < 0.5 ? -1.0 : 1.0;
  float asp = clamp(uAspect, 0.72, 1.32);

  // Smooth Hermite weights for each chapter sculptural pose
  float w0 = 1.0 - smoothstep(0.05, 0.92, uMorph);
  float w1 = smoothstep(0.15, 0.95, uMorph) * (1.0 - smoothstep(1.12, 1.98, uMorph));
  float w23 = smoothstep(1.22, 2.1, uMorph) * (1.0 - smoothstep(3.15, 3.85, uMorph));
  float w4 = smoothstep(3.25, 3.92, uMorph) * (1.0 - smoothstep(4.22, 4.78, uMorph));
  float w5 = smoothstep(4.32, 4.92, uMorph) * (1.0 - smoothstep(5.28, 5.88, uMorph));
  float w67 = smoothstep(5.38, 6.25, uMorph);
  float wSum = max(w0 + w1 + w23 + w4 + w5 + w67, 0.0001);

  // --- Ch 01 (home): Calm recessed Obsidian Light Horizon behind the traced STS monogram relief ---
  float arc = pow(max(u, 0.0001), 0.92);
  float breath0 = sin(arc * 3.8 - uTime * 0.34 + row * 1.25);
  vec3 p0 = vec3(
    mix(3.2, 13.6, arc) * asp + (row - 0.5) * 1.05 * asp,
    sin(arc * 2.8 - 0.35 + uTime * 0.2) * 1.45 - 0.65 + (row - 0.5) * 0.56,
    -14.6 - arc * 5.8 - abs(row - 0.5) * 2.6 + breath0 * 0.32
  );
  vec3 r0 = vec3(0.14 + (row - 0.5) * 0.12, -0.44 + arc * 0.7, 0.26 - arc * 0.52 + breath0 * 0.05);
  vec3 s0 = vec3(0.84, 0.54 + (1.0 - abs(row - 0.5) * 1.4) * 0.72 + sin(arc * 3.14159) * 0.18, 0.92);

  // --- Ch 02 (about): Flowing Diagonal Champagne-Bronze Cascade ---
  float diag = col * 2.0 - 1.0;
  float streamWave = sin(diag * 3.0 + row * 2.2 - uTime * 0.4);
  vec3 p1 = vec3(
    diag * 10.4 * asp,
    -3.2 + row * 6.8 + streamWave * 0.9 + diag * 1.2,
    -10.8 - abs(diag) * 4.5 - row * 2.9
  );
  vec3 r1 = vec3(0.24, 0.36 * diag, 1.1 + streamWave * 0.16);
  vec3 s1 = vec3(0.82, 1.44, 0.86);

  // --- Ch 03–04 (achievements/olympiads): Calm Ascending Harmonic Terraces ---
  float rankX = col;
  float stepH = floor(rankX * 7.0) / 7.0;
  vec3 p23 = vec3(
    side * (4.2 + rankX * 6.8) * asp,
    -3.5 + stepH * 5.7 + (row - 0.5) * 1.35 + sin(uTime * 0.3 + u * 6.2831) * 0.16,
    -8.6 - rankX * 4.8 - row * 3.5
  );
  vec3 r23 = vec3(0.06, -side * 0.36, side * -0.05);
  vec3 s23 = vec3(1.28, 0.65 + stepH * 1.08, 1.12);

  // --- Ch 05 (chess): Brutalist 8x8 Amphitheater ---
  float isBoard = step(aIndex, 63.5);
  float c8 = mod(aIndex, 8.0);
  float r8 = floor(aIndex / 8.0);
  float checker = mod(c8 + r8, 2.0);
  float evalRipple = sin((c8 + r8) * 0.65 - uTime * 1.05) * 0.1;
  vec3 pBoard = vec3(
    (c8 - 3.5) * 1.32 * asp,
    -2.9 + (r8 - 3.5) * 0.24 + checker * 0.38 + evalRipple,
    -11.6 - (r8 - 3.5) * 1.15
  );
  vec3 rBoard = vec3(-1.12, 0.0, 0.0);
  vec3 sBoard = vec3(7.4, 0.42, 1.85);

  float flankSlot = (aIndex - 64.0) / max(1.0, 200.0);
  vec3 pFlank = vec3(
    side * (8.5 + fract(flankSlot * 3.7) * 4.2) * asp,
    -4.0 + fract(flankSlot * 7.1) * 6.2,
    -14.2 - flankSlot * 8.0
  );
  vec3 p4 = mix(pFlank, pBoard, isBoard);
  vec3 r4 = mix(vec3(0.0, -side * 0.38, 0.0), rBoard, isBoard);
  vec3 s4 = mix(vec3(0.62, 0.42, 0.56), sBoard, isBoard);

  // --- Ch 06 (leadership): Poised Outer Obsidian Gallery Framing Monolith Cube ---
  float slabIdx = mod(aIndex, 4.0);
  float isFocus = 1.0 - smoothstep(0.0, 0.8, abs(slabIdx - uLeadership));
  float outerX = side * (9.0 + row * 3.8 + (slabIdx - 1.5) * 0.25) * asp;
  vec3 p5 = vec3(
    outerX,
    -0.4 + (slabIdx - 1.5) * 1.45 + sin(uTime * 0.32 + slabIdx) * 0.15,
    -13.4 + isFocus * 0.88 - row * 4.2
  );
  vec3 r5 = vec3(0.04, -side * (0.36 + isFocus * 0.2), (uLeadership - 1.5) * 0.04);
  vec3 s5 = vec3(0.95, 0.72 + isFocus * 0.46, 1.05);

  // --- Ch 07–08 (beyond/projects): Infinity Light Aperture ---
  float corridor = pow(max(u, 0.0001), 0.78);
  vec3 p67 = vec3(
    side * (4.2 + (1.0 - corridor) * 5.8 + row * 2.2) * asp,
    (row - 0.5) * 7.2 + sin(corridor * 4.5 + uTime * 0.28) * 0.4,
    -5.6 - corridor * 24.0
  );
  vec3 r67 = vec3(0.0, -side * 0.48, side * (row - 0.5) * 0.24);
  vec3 s67 = vec3(0.95, 1.3 + (1.0 - corridor) * 0.34, 1.1);

  // Weighted continuous morph across all 8 chapters
  vec3 pos = (p0 * w0 + p1 * w1 + p23 * w23 + p4 * w4 + p5 * w5 + p67 * w67) / wSum;
  vec3 rot = (r0 * w0 + r1 * w1 + r23 * w23 + r4 * w4 + r5 * w5 + r67 * w67) / wSum;
  vec3 scl = (s0 * w0 + s1 * w1 + s23 * w23 + s4 * w4 + s5 * w5 + s67 * w67) / wSum;

  // Magnetic silk cursor force-field (smooth parting + subtle tilt)
  float depthPlane = max(6.0 - pos.z, 3.0);
  float halfH = depthPlane * 0.466;
  vec2 ptrWorld = vec2(uPointer.x * halfH * asp, -uPointer.y * halfH);
  vec2 toBlade = pos.xy - ptrWorld;
  float dist2 = dot(toBlade, toBlade);
  float silkField = exp(-dist2 / max(halfH * halfH * 0.38, 4.0));
  vec2 awayDir = normalize(toBlade + vec2(0.0001));
  pos.xy += awayDir * silkField * (0.58 + uScrollVel * 0.12);
  pos.z += silkField * 0.78;
  rot.y += silkField * (uPointer.x - pos.x * 0.04) * 0.36;
  rot.x += silkField * (-uPointer.y * 0.3) + uPointerVel.y * silkField * 0.05;

  // Subtle concentric resonance wave on viewport click / double-click
  float dWave = length(pos.xy - ptrWorld) * 0.18;
  float shockT = dWave - (1.0 - uShock) * 2.4;
  float resT = dWave - (1.0 - uResonance) * 3.1;
  float pulse = exp(-(shockT * shockT) * 5.0) * uShock * 0.56 + exp(-(resT * resT) * 4.2) * uResonance * 0.96;
  pos.z += pulse * 1.15;
  rot.y += pulse * 0.24 * side;

  // Apply local tapered blade transform completely on the GPU
  mat3 R = eulerMat(rot.x, rot.y, rot.z);
  vec3 safeScl = max(scl, vec3(0.001));
  vec3 localScaled = position * safeScl;
  vec3 worldOffset = R * localScaled;
  vec3 finalPos = pos + worldOffset;

  // Correct inverse-transpose normal transform for non-uniform scale (fixes skewed chess-slab highlights)
  vec3 correctedLocalNormal = normalize(normal / safeScl);
  vec3 correctedLocalTangent = normalize(vec3(0.0, 1.0, 0.0) * safeScl);

  vec4 mvPos = modelViewMatrix * vec4(finalPos, 1.0);
  vWorldPos = (modelMatrix * vec4(finalPos, 1.0)).xyz;
  vViewPos = -mvPos.xyz;
  vFogDepth = -mvPos.z;
  vNormalView = normalize(normalMatrix * (R * correctedLocalNormal));
  vTangentView = normalize(normalMatrix * (R * correctedLocalTangent));
  vBladeUv = uv;
  vAccent = clamp(checker * isBoard * w4 + isFocus * w5 * 0.42 + (1.0 - u) * w0 * 0.45 + rnd * 0.18, 0.0, 1.0);
  vEdgeEnergy = clamp(silkField * 0.65 + pulse * 1.0 + abs(uScrollVel) * 0.22 + uXray * 0.35, 0.0, 1.35);

  // Per-chapter readability dimming behind editorial typography, top nav, bottom ledger, and Ch 01 STS centerpiece
  float topCalm0 = 1.0 - smoothstep(1.2, 2.8, pos.y) * 0.55;
  float botCalm0 = 1.0 - smoothstep(-1.4, -2.9, pos.y) * 0.65;
  float leftCalm0 = smoothstep(1.6, 5.4, pos.x);
  float dim0 = mix(0.18, 0.56, leftCalm0) * topCalm0 * botCalm0;
  float dim1 = mix(0.42, 0.88, smoothstep(-3.0, 4.2, pos.x));
  float dim4 = mix(0.78, 0.34, (1.0 - isBoard) * smoothstep(-1.5, 4.8, pos.x));
  float dim5 = mix(0.36, 0.24, smoothstep(-1.0, 5.5, pos.x));
  vReadDim = clamp((dim0 * w0 + dim1 * w1 + 0.88 * w23 + dim4 * w4 + dim5 * w5 + 0.86 * w67) / wSum, 0.16, 1.0);

  gl_Position = projectionMatrix * mvPos;
}
`;

const louvreFragmentShader = `
uniform float uTime;
uniform float uXray;
uniform vec3 uVoidColor;
uniform vec3 uSurfaceColor;
uniform vec3 uChampagne;
uniform vec3 uBronze;
uniform vec3 uPlatinum;
uniform vec3 uCyan;
varying vec3 vNormalView;
varying vec3 vTangentView;
varying vec3 vViewPos;
varying vec3 vWorldPos;
varying vec2 vBladeUv;
varying float vAccent;
varying float vEdgeEnergy;
varying float vFogDepth;
varying float vReadDim;

void main() {
  vec3 N = normalize(vNormalView + vec3(0.0, 0.0, 0.0001));
  vec3 T = normalize(vTangentView + vec3(0.0, 0.0, 0.0001));
  vec3 V = normalize(vViewPos + vec3(0.0, 0.0, 0.0001));

  // Architectural 3-point softbox directions
  vec3 Lkey = normalize(vec3(0.58, 0.72, 0.62));
  vec3 Lrim = normalize(vec3(-0.78, 0.26, -0.58));
  vec3 Hkey = normalize(Lkey + V);
  vec3 Hrim = normalize(Lrim + V);

  // Anisotropic brushed-champagne metal streak aligned along blade length
  float tdhKey = dot(T, Hkey);
  float tdhRim = dot(T, Hrim);
  float anisoKey = pow(max(1.0 - abs(tdhKey), 0.0001), 18.0);
  float anisoTight = pow(max(1.0 - abs(tdhKey), 0.0001), 58.0);
  float anisoRim = pow(max(1.0 - abs(tdhRim), 0.0001), 24.0);

  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fresnel = pow(max(1.0 - ndv, 0.0001), 3.0);
  float diffKey = smoothstep(-0.12, 0.92, dot(N, Lkey));

  // Architectural bevel edge sheen & X-Ray CAD elevation slices
  vec2 bDist = min(vBladeUv, 1.0 - vBladeUv);
  float edgeLine = 1.0 - smoothstep(0.012, 0.056, min(bDist.x, bDist.y));
  float cadSlice = 1.0 - smoothstep(0.0, 0.055, abs(fract(vWorldPos.y * 1.15 - uTime * 0.2) - 0.5));

  // True linear-space deep obsidian body (fixes prior sRGB-in-linear slate wash!)
  vec3 obsidianLow = uVoidColor * 1.15;
  vec3 obsidianHigh = uSurfaceColor * 1.85 + uVoidColor * 0.35;
  vec3 obsidian = mix(obsidianLow, obsidianHigh, diffKey * 0.7 + vAccent * 0.3);

  vec3 warmMetal = mix(uBronze, uChampagne, clamp(0.42 + vAccent * 0.52, 0.0, 1.0));
  vec3 litNormal = obsidian
    + (warmMetal * (anisoKey * 0.4 + diffKey * vAccent * 0.18 + edgeLine * (0.18 + vEdgeEnergy * 0.3))
    + uPlatinum * (anisoTight * 0.52 + anisoRim * 0.34 + fresnel * 0.24)
    + warmMetal * smoothstep(-4.8, -0.4, -vWorldPos.y) * 0.07) * vReadDim;

  // Surgical cyan CAD elevation slices strictly in X-Ray telemetry mode
  vec3 xrayBase = mix(uVoidColor, uCyan * 0.08, 0.45);
  vec3 litXray = xrayBase
    + (uCyan * (fresnel * 0.8 + edgeLine * 1.0 + cadSlice * 0.46 + anisoKey * 0.3)
    + uPlatinum * (edgeLine * 0.28 + anisoTight * 0.42)) * mix(0.45, 1.0, vReadDim);

  vec3 col = mix(litNormal, litXray, uXray);

  // Seamless linear-space exponential depth fog tuned for recessed Ch 01 louvers
  float fogAmt = 1.0 - exp(-vFogDepth * vFogDepth * 0.00105);
  col = mix(col, uVoidColor, clamp(fogAmt, 0.0, 1.0));

  float alpha = mix(0.92, clamp(0.24 + edgeLine * 0.72 + fresnel * 0.56 + cadSlice * 0.3, 0.0, 0.94), uXray);
  alpha *= (1.0 - smoothstep(32.0, 48.0, vFogDepth)) * mix(0.38, 1.0, vReadDim);
  if (alpha < 0.01) discard;

  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const arcVertexShader = `
attribute float aSeed;
varying vec2 vUv;
varying float vSeed;

void main() {
  vUv = uv;
  vSeed = aSeed;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const arcFragmentShader = `
uniform float uTime;
uniform float uOpacity;
uniform float uXray;
uniform vec3 uChampagne;
uniform vec3 uHighlight;
uniform vec3 uCyan;
varying vec2 vUv;
varying float vSeed;

void main() {
  float across = abs(vUv.y - 0.5) * 2.0;
  float core = exp(-across * across * 16.0);
  float endFade = smoothstep(0.0, 0.06, vUv.x) * (1.0 - smoothstep(0.94, 1.0, vUv.x));
  float head = fract(uTime * 0.38 + vSeed * 3.17);
  float d = head - vUv.x;
  float comet = exp(-(d * d) * 70.0) + step(0.0, d) * exp(-d * 6.5) * 0.38;
  vec3 col = mix(uChampagne, uCyan, uXray * 0.92);
  float alpha = core * endFade * (0.22 + comet * 1.0) * uOpacity;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(mix(col, uHighlight, comet * 0.55), clamp(alpha, 0.0, 0.9));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// 4 valid L-shaped knight-tour parabolic leaps (b1 -> c3 -> d5 -> e7 -> f5)
const KNIGHT_HOPS: readonly [number, number, number, number][] = [
  [1, 0, 2, 2],
  [2, 2, 3, 4],
  [3, 4, 4, 6],
  [4, 6, 5, 4],
];

function createTaperedBladeGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(0.14, 2.75, 0.58, 1, 2, 1);
  const pos = geo.attributes["position"] as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const tipTaper = 1 - Math.abs(y / 1.375) * 0.28;
    const edgeTaper = 1 - Math.abs(z / 0.29) * 0.36;
    pos.setX(i, x * edgeTaper);
    pos.setZ(i, z * tipTaper);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildKnightTourGeometry(aspScale = 1): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const seeds: number[] = [];
  const indices: number[] = [];
  const pt = new THREE.Vector3();
  const next = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const halfW = 0.022;
  const segs = 26;
  let vOff = 0;

  const sq = (f: number, r: number) =>
    new THREE.Vector3((f - 3.5) * 1.32 * aspScale, -2.0 + (r - 3.5) * 0.28, -9.8 - (r - 3.5) * 1.12);

  KNIGHT_HOPS.forEach(([f1, r1, f2, r2], idx) => {
    const a = sq(f1, r1);
    const b = sq(f2, r2);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y += 1.9 + (idx % 2) * 0.55;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const seed = idx * 0.27;
    const startV = vOff;

    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      curve.getPoint(u, pt);
      curve.getPoint(Math.min(1, u + 0.02), next);
      tangent.subVectors(next, pt).normalize();
      side.crossVectors(tangent, up);
      if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
      side.normalize().multiplyScalar(halfW);
      positions.push(pt.x - side.x, pt.y - side.y, pt.z - side.z, pt.x + side.x, pt.y + side.y, pt.z + side.z);
      uvs.push(u, 0, u, 1);
      seeds.push(seed, seed);
      vOff += 2;
    }
    for (let i = 0; i < segs; i++) {
      const k = startV + i * 2;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
  geo.setIndex(indices);
  return geo;
}

export default function ChapterWorldGroups({
  runtime,
  resonanceRef,
  profile,
  reduce,
}: {
  runtime: React.RefObject<WorldRuntimeState>;
  resonanceRef: React.RefObject<ResonancePulseState>;
  profile: GpuProfile;
  reduce: boolean;
}) {
  const { camera } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const arcsGroupRef = useRef<THREE.Group>(null);
  const morphRef = useRef({ value: 0, leadership: 0, chessOpacity: 0 });

  const bladeCount = profile.tier === "high" ? 260 : profile.tier === "medium" ? 160 : 90;

  const assets = useMemo(() => {
    const geometry = createTaperedBladeGeometry();
    const rows = 8;
    const cols = Math.ceil(bladeCount / rows);
    const seedArr = new Float32Array(bladeCount * 4);
    const idxArr = new Float32Array(bladeCount);

    for (let i = 0; i < bladeCount; i++) {
      const r = i % rows;
      const c = Math.floor(i / rows);
      seedArr[i * 4] = bladeCount > 1 ? i / (bladeCount - 1) : 0;
      seedArr[i * 4 + 1] = rows > 1 ? r / (rows - 1) : 0.5;
      seedArr[i * 4 + 2] = cols > 1 ? c / (cols - 1) : 0.5;
      seedArr[i * 4 + 3] = (i * 0.6180339887) % 1;
      idxArr[i] = i;
    }

    geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seedArr, 4));
    geometry.setAttribute("aIndex", new THREE.InstancedBufferAttribute(idxArr, 1));

    const uniforms = {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uLeadership: { value: 0 },
      uAspect: { value: 1.0 },
      uScrollVel: { value: 0 },
      uShock: { value: 0 },
      uResonance: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uPointerVel: { value: new THREE.Vector2(0, 0) },
      uXray: { value: 0 },
      uVoidColor: { value: runtime.current.voidColor.clone() },
      uSurfaceColor: { value: runtime.current.surfaceColor.clone() },
      uChampagne: { value: runtime.current.moodPrimary.clone() },
      uBronze: { value: runtime.current.moodSecondary.clone() },
      uPlatinum: { value: runtime.current.platinum.clone() },
      uCyan: { value: runtime.current.cyan.clone() },
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: louvreVertexShader,
      fragmentShader: louvreFragmentShader,
      transparent: true,
      depthWrite: true,
    });

    const arcGeo = buildKnightTourGeometry(1);
    const arcUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uXray: { value: 0 },
      uChampagne: { value: runtime.current.moodPrimary.clone() },
      uHighlight: { value: runtime.current.moodHighlight.clone() },
      uCyan: { value: runtime.current.cyan.clone() },
    };
    const arcMat = new THREE.ShaderMaterial({
      uniforms: arcUniforms,
      vertexShader: arcVertexShader,
      fragmentShader: arcFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    return { geometry, material, uniforms, arcGeo, arcMat, arcUniforms };
  }, [bladeCount, runtime]);

  // Upload identity instance matrices once — all motion executes 100% on the GPU
  useEffect(() => {
    const mesh = meshRef.current;
    if (mesh) {
      const identity = new THREE.Matrix4();
      for (let i = 0; i < bladeCount; i++) {
        mesh.setMatrixAt(i, identity);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    return () => {
      assets.geometry.dispose();
      assets.material.dispose();
      assets.arcGeo.dispose();
      assets.arcMat.dispose();
    };
  }, [assets, bladeCount]);

  useFrame((_, delta) => {
    if (reduce || (typeof document !== "undefined" && document.hidden)) return;
    const dt = Math.min(delta, 0.05);
    const state = runtime.current;
    const m = morphRef.current;

    const targetMorph = THREE.MathUtils.lerp(state.scrollProgress * 7, state.activeChapterIndex, 0.35);
    m.value = damp(m.value, targetMorph, dt, 4.4);
    m.leadership = damp(m.leadership, state.activeLeadershipIndex, dt, 5.8);

    const chessDist = Math.abs(m.value - 4);
    const targetChess =
      state.activeChapterIndex === 4
        ? 1
        : Math.max(0, 1 - THREE.MathUtils.smoothstep(chessDist, 0.25, 0.72));
    m.chessOpacity = damp(m.chessOpacity, targetChess, dt, 6.2);

    if (rootGroupRef.current) {
      rootGroupRef.current.position.set(camera.position.x * 0.42, camera.position.y * 0.32, camera.position.z - 0.5);
    }

    const u = assets.uniforms;
    u.uTime.value = state.time;
    u.uMorph.value = m.value;
    u.uLeadership.value = m.leadership;
    u.uAspect.value = state.aspectScale;
    u.uScrollVel.value = state.scrollVel;
    u.uShock.value = state.shock;
    u.uResonance.value = resonanceRef.current.value;
    u.uPointer.value.copy(state.smoothPointer);
    u.uPointerVel.value.copy(state.smoothVel);
    u.uXray.value = state.xrayBlend;
    u.uVoidColor.value.copy(state.voidColor);
    u.uSurfaceColor.value.copy(state.surfaceColor);
    u.uChampagne.value.copy(state.moodPrimary);
    u.uBronze.value.copy(state.moodSecondary);
    u.uPlatinum.value.copy(state.platinum);
    u.uCyan.value.copy(state.cyan);

    if (arcsGroupRef.current) {
      arcsGroupRef.current.visible = m.chessOpacity > 0.01;
      arcsGroupRef.current.scale.set(Math.max(0.75, state.aspectScale), 1, 1);
      assets.arcUniforms.uTime.value = state.time;
      assets.arcUniforms.uOpacity.value = m.chessOpacity * 0.9;
      assets.arcUniforms.uXray.value = state.xrayBlend;
      assets.arcUniforms.uChampagne.value.copy(state.moodPrimary);
      assets.arcUniforms.uHighlight.value.copy(state.moodHighlight);
      assets.arcUniforms.uCyan.value.copy(state.cyan);
    }
  });

  return (
    <group ref={rootGroupRef}>
      <instancedMesh
        ref={meshRef}
        args={[assets.geometry, assets.material, bladeCount]}
        frustumCulled={false}
      />
      <group ref={arcsGroupRef} visible={false}>
        <mesh geometry={assets.arcGeo} material={assets.arcMat} frustumCulled={false} />
      </group>
    </group>
  );
}

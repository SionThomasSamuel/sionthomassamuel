import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { GpuProfile } from "./gpuTier";
import { damp } from "./motion";
import type { ResonancePulseState } from "./VelocityPostFx";
import type { WorldRuntimeState } from "./worldRuntime";

/* ============================================================================
   UNIFIED SCULPTURAL GPU LOUVRE RIBBON FIELD — ROUND 6 (ARCHITECTURAL RESET)
   One cohesive, museum-grade InstancedMesh sculpture (high: 260, medium: 160,
   low: 90) morphing seamlessly across Chapters 01-08 entirely on the GPU via
   custom GLSL vertex + fragment shaders (zero CPU matrix loops in useFrame):
     - Ch 01 (home):         Obsidian light horizon sweeping right/lower flank
     - Ch 02 (about):        Flowing diagonal molten-gold cascade stream
     - Ch 03-04 (ach/oly):   Calm ascending harmonic podium terraces
     - Ch 05 (chess):        8x8 brutalist amphitheater + 4 knight-tour arcs
     - Ch 06 (leadership):   Poised 4-slab obsidian gallery framing DOM cube
     - Ch 07-08 (bey/proj):  Symmetrical infinity light aperture toward finale
   Zero human imagery, zero TorusGeometry/circular rings, GLSL ES 1.0 safe.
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

  // --- Ch 01 (home): Monumental Obsidian Light Horizon (right flank, clearing bottom proof ledger) ---
  float arc = pow(max(u, 0.0001), 0.9);
  float breath0 = sin(arc * 4.2 - uTime * 0.42 + row * 1.4);
  vec3 p0 = vec3(
    mix(1.35, 10.6, arc) * asp + (row - 0.5) * 1.25 * asp,
    sin(arc * 3.2 - 0.35 + uTime * 0.24) * 2.25 + 0.35 + (row - 0.5) * 0.76,
    -6.0 - arc * 5.2 - abs(row - 0.5) * 3.2 + breath0 * 0.5
  );
  vec3 r0 = vec3(0.14 + (row - 0.5) * 0.16, -0.44 + arc * 0.78, 0.34 - arc * 0.62 + breath0 * 0.08);
  vec3 s0 = vec3(1.0, 0.74 + (1.0 - abs(row - 0.5) * 1.45) * 1.2 + sin(arc * 3.14159) * 0.35, 1.02);

  // --- Ch 02 (about): Flowing Diagonal Molten-Gold Cascade Stream ---
  float diag = col * 2.0 - 1.0;
  float streamWave = sin(diag * 3.1 + row * 2.4 - uTime * 0.45);
  vec3 p1 = vec3(
    diag * 10.2 * asp,
    -3.2 + row * 6.8 + streamWave * 0.95 + diag * 1.25,
    -10.6 - abs(diag) * 4.4 - row * 2.8
  );
  vec3 r1 = vec3(0.24, 0.38 * diag, 1.12 + streamWave * 0.18);
  vec3 s1 = vec3(0.8, 1.48, 0.86);

  // --- Ch 03-04 (achievements/olympiads): Calm Ascending Harmonic Terraces ---
  float rankX = col;
  float stepH = floor(rankX * 7.0) / 7.0;
  vec3 p23 = vec3(
    side * (4.1 + rankX * 6.8) * asp,
    -3.6 + stepH * 5.8 + (row - 0.5) * 1.4 + sin(uTime * 0.32 + u * 6.2831) * 0.18,
    -8.4 - rankX * 4.8 - row * 3.4
  );
  vec3 r23 = vec3(0.06, -side * 0.36, side * -0.05);
  vec3 s23 = vec3(1.32, 0.65 + stepH * 1.1, 1.14);

  // --- Ch 05 (chess): Sculptural 8x8 Brutalist Amphitheater (dropped lower/deeper to clear rating ledger) ---
  float isBoard = step(aIndex, 63.5);
  float c8 = mod(aIndex, 8.0);
  float r8 = floor(aIndex / 8.0);
  float checker = mod(c8 + r8, 2.0);
  float evalRipple = sin((c8 + r8) * 0.65 - uTime * 1.15) * 0.12;
  vec3 pBoard = vec3(
    (c8 - 3.5) * 1.32 * asp,
    -2.9 + (r8 - 3.5) * 0.24 + checker * 0.38 + evalRipple,
    -11.6 - (r8 - 3.5) * 1.15
  );
  vec3 rBoard = vec3(-1.12, 0.0, 0.0);
  vec3 sBoard = vec3(7.4, 0.42, 1.85);

  float flankSlot = (aIndex - 64.0) / max(1.0, 200.0);
  vec3 pFlank = vec3(
    side * (8.4 + fract(flankSlot * 3.7) * 4.4) * asp,
    -4.0 + fract(flankSlot * 7.1) * 6.2,
    -14.2 - flankSlot * 8.0
  );
  vec3 p4 = mix(pFlank, pBoard, isBoard);
  vec3 r4 = mix(vec3(0.0, -side * 0.38, 0.0), rBoard, isBoard);
  vec3 s4 = mix(vec3(0.62, 0.42, 0.56), sBoard, isBoard);

  // --- Ch 06 (leadership): Poised Outer Obsidian Gallery Framing Cube & Dossier ---
  float slabIdx = mod(aIndex, 4.0);
  float isFocus = 1.0 - smoothstep(0.0, 0.8, abs(slabIdx - uLeadership));
  float outerX = side * (8.8 + row * 3.8 + (slabIdx - 1.5) * 0.25) * asp;
  vec3 p5 = vec3(
    outerX,
    -0.4 + (slabIdx - 1.5) * 1.45 + sin(uTime * 0.35 + slabIdx) * 0.16,
    -13.2 + isFocus * 0.9 - row * 4.2
  );
  vec3 r5 = vec3(0.04, -side * (0.36 + isFocus * 0.2), (uLeadership - 1.5) * 0.04);
  vec3 s5 = vec3(0.95, 0.72 + isFocus * 0.48, 1.05);

  // --- Ch 07-08 (beyond/projects): Infinity Light Aperture ---
  float corridor = pow(max(u, 0.0001), 0.78);
  vec3 p67 = vec3(
    side * (4.1 + (1.0 - corridor) * 5.8 + row * 2.2) * asp,
    (row - 0.5) * 7.2 + sin(corridor * 4.5 + uTime * 0.3) * 0.42,
    -5.4 - corridor * 24.0
  );
  vec3 r67 = vec3(0.0, -side * 0.48, side * (row - 0.5) * 0.26);
  vec3 s67 = vec3(0.95, 1.32 + (1.0 - corridor) * 0.35, 1.1);

  // Weighted continuous morph across all 8 chapters
  vec3 pos = (p0 * w0 + p1 * w1 + p23 * w23 + p4 * w4 + p5 * w5 + p67 * w67) / wSum;
  vec3 rot = (r0 * w0 + r1 * w1 + r23 * w23 + r4 * w4 + r5 * w5 + r67 * w67) / wSum;
  vec3 scl = (s0 * w0 + s1 * w1 + s23 * w23 + s4 * w4 + s5 * w5 + s67 * w67) / wSum;

  // Magnetic silk cursor force-field (smooth parting + graceful tilt toward pointer)
  float depthPlane = max(6.0 - pos.z, 3.0);
  float halfH = depthPlane * 0.466;
  vec2 ptrWorld = vec2(uPointer.x * halfH * asp, -uPointer.y * halfH);
  vec2 toBlade = pos.xy - ptrWorld;
  float dist2 = dot(toBlade, toBlade);
  float silkField = exp(-dist2 / max(halfH * halfH * 0.36, 4.0));
  vec2 awayDir = normalize(toBlade + vec2(0.0001));
  pos.xy += awayDir * silkField * (0.68 + uScrollVel * 0.14);
  pos.z += silkField * 0.92;
  rot.y += silkField * (uPointer.x - pos.x * 0.04) * 0.42;
  rot.x += silkField * (-uPointer.y * 0.35) + uPointerVel.y * silkField * 0.06;

  // Subtle concentric resonance wave on viewport click / double-click
  float dWave = length(pos.xy - ptrWorld) * 0.18;
  float shockT = dWave - (1.0 - uShock) * 2.4;
  float resT = dWave - (1.0 - uResonance) * 3.1;
  float pulse = exp(-(shockT * shockT) * 5.0) * uShock * 0.65 + exp(-(resT * resT) * 4.2) * uResonance * 1.15;
  pos.z += pulse * 1.35;
  rot.y += pulse * 0.28 * side;

  // Apply local tapered blade transform completely on the GPU
  mat3 R = eulerMat(rot.x, rot.y, rot.z);
  vec3 localScaled = position * scl;
  vec3 worldOffset = R * localScaled;
  vec3 finalPos = pos + worldOffset;

  vec4 mvPos = modelViewMatrix * vec4(finalPos, 1.0);
  vWorldPos = (modelMatrix * vec4(finalPos, 1.0)).xyz;
  vViewPos = -mvPos.xyz;
  vFogDepth = -mvPos.z;
  vNormalView = normalize(normalMatrix * (R * normal));
  vTangentView = normalize(normalMatrix * (R * vec3(0.0, 1.0, 0.0)));
  vBladeUv = uv;
  vAccent = clamp(checker * isBoard * w4 + isFocus * w5 * 0.42 + (1.0 - u) * w0 * 0.45 + rnd * 0.18, 0.0, 1.0);
  vEdgeEnergy = clamp(silkField * 0.72 + pulse * 1.15 + abs(uScrollVel) * 0.25 + uXray * 0.35, 0.0, 1.4);

  // Per-chapter readability dimming behind editorial typography zones
  float dim0 = 1.0 - smoothstep(-2.4, -0.6, -pos.y) * smoothstep(2.8, -0.5, pos.x) * 0.62;
  float dim1 = mix(0.46, 0.86, smoothstep(-3.0, 4.2, pos.x));
  float dim4 = mix(0.76, 0.36, (1.0 - isBoard) * smoothstep(-1.5, 4.8, pos.x));
  float dim5 = mix(0.38, 0.24, smoothstep(-1.0, 5.5, pos.x));
  vReadDim = clamp((dim0 * w0 + dim1 * w1 + 0.88 * w23 + dim4 * w4 + dim5 * w5 + 0.86 * w67) / wSum, 0.2, 1.0);

  gl_Position = projectionMatrix * mvPos;
}
`;

const louvreFragmentShader = `
uniform float uTime;
uniform float uXray;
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

  // Studio 3-point softbox directions (Apple Titanium / Lusion lighting)
  vec3 Lkey = normalize(vec3(0.55, 0.72, 0.62));
  vec3 Lrim = normalize(vec3(-0.78, 0.24, -0.58));
  vec3 Hkey = normalize(Lkey + V);
  vec3 Hrim = normalize(Lrim + V);

  // Anisotropic brushed-champagne metal streak along blade length
  float tdhKey = dot(T, Hkey);
  float tdhRim = dot(T, Hrim);
  float anisoKey = pow(max(1.0 - abs(tdhKey), 0.0001), 16.0);
  float anisoTight = pow(max(1.0 - abs(tdhKey), 0.0001), 54.0);
  float anisoRim = pow(max(1.0 - abs(tdhRim), 0.0001), 22.0);

  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fresnel = pow(max(1.0 - ndv, 0.0001), 2.8);
  float diffKey = smoothstep(-0.15, 0.92, dot(N, Lkey));

  // Crisp blade wireframe bevel border for architectural sharpness & X-Ray CAD slices
  vec2 bDist = min(vBladeUv, 1.0 - vBladeUv);
  float edgeLine = 1.0 - smoothstep(0.015, 0.065, min(bDist.x, bDist.y));
  float cadSlice = 1.0 - smoothstep(0.0, 0.06, abs(fract(vWorldPos.y * 1.15 - uTime * 0.22) - 0.5));

  // Velvety obsidian body + brushed champagne-gold reflection + cool platinum rim
  vec3 obsidian = mix(vec3(0.022, 0.024, 0.032), vec3(0.056, 0.058, 0.072), diffKey * 0.75 + vAccent * 0.25);
  vec3 warmMetal = mix(uBronze, uChampagne, clamp(0.45 + vAccent * 0.55, 0.0, 1.0));
  vec3 litNormal = obsidian
    + (warmMetal * (anisoKey * 0.56 + diffKey * vAccent * 0.26 + edgeLine * (0.28 + vEdgeEnergy * 0.42))
    + uPlatinum * (anisoTight * 0.72 + anisoRim * 0.48 + fresnel * 0.34)
    + warmMetal * smoothstep(-4.8, -0.4, -vWorldPos.y) * 0.14) * vReadDim;

  // Surgical cyan CAD elevation slices in X-Ray mode
  vec3 litXray = vec3(0.018, 0.042, 0.056)
    + (uCyan * (fresnel * 0.85 + edgeLine * 1.1 + cadSlice * 0.52 + anisoKey * 0.35)
    + vec3(0.92, 0.99, 1.0) * (edgeLine * 0.35 + anisoTight * 0.5)) * mix(0.45, 1.0, vReadDim);

  vec3 col = mix(litNormal, litXray, uXray);

  // Seamless exponential depth fog fading straight into #050507 obsidian
  float fogAmt = 1.0 - exp(-vFogDepth * vFogDepth * 0.00145);
  col = mix(col, vec3(0.0196, 0.0196, 0.0274), clamp(fogAmt, 0.0, 1.0));

  float alpha = mix(0.96, clamp(0.24 + edgeLine * 0.74 + fresnel * 0.58 + cadSlice * 0.32, 0.0, 0.95), uXray);
  alpha *= (1.0 - smoothstep(28.0, 44.0, vFogDepth)) * mix(0.42, 1.0, vReadDim);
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
uniform vec3 uCyan;
varying vec2 vUv;
varying float vSeed;

void main() {
  float across = abs(vUv.y - 0.5) * 2.0;
  float core = exp(-across * across * 14.0);
  float endFade = smoothstep(0.0, 0.06, vUv.x) * (1.0 - smoothstep(0.94, 1.0, vUv.x));
  float head = fract(uTime * 0.42 + vSeed * 3.17);
  float d = head - vUv.x;
  float comet = exp(-(d * d) * 65.0) + step(0.0, d) * exp(-d * 6.5) * 0.42;
  vec3 col = mix(uChampagne, uCyan, uXray * 0.92);
  float alpha = core * endFade * (0.24 + comet * 1.1) * uOpacity;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(mix(col, vec3(0.98, 0.96, 0.9), comet * 0.65), clamp(alpha, 0.0, 0.92));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// 4 razor-sharp valid L-shaped knight-tour parabolic leaps (b1 -> c3 -> d5 -> e7 -> f5)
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
    // Taper gently at top/bottom tips and knife-edge front/back for machined titanium louver glint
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
  const halfW = 0.024;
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
      uChampagne: { value: runtime.current.moodPrimary.clone() },
      uBronze: { value: runtime.current.moodSecondary.clone() },
      uPlatinum: { value: new THREE.Color("#E5EBF5") },
      uCyan: { value: new THREE.Color("#67E8F9") },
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
      uCyan: { value: new THREE.Color("#67E8F9") },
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

    // Smoothly blend continuous scroll progress [0..7] with active discrete chapter anchor
    const targetMorph = THREE.MathUtils.lerp(state.scrollProgress * 7, state.activeChapterIndex, 0.35);
    m.value = damp(m.value, targetMorph, dt, 4.4);
    m.leadership = damp(m.leadership, state.activeLeadershipIndex, dt, 5.8);

    const chessDist = Math.abs(m.value - 4);
    const targetChess = state.activeChapterIndex === 4 ? 1 : Math.max(0, 1 - THREE.MathUtils.smoothstep(chessDist, 0.25, 0.72));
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
    u.uChampagne.value.copy(state.moodPrimary);
    u.uBronze.value.copy(state.moodSecondary);

    if (arcsGroupRef.current) {
      arcsGroupRef.current.visible = m.chessOpacity > 0.01;
      arcsGroupRef.current.scale.set(Math.max(0.75, state.aspectScale), 1, 1);
      assets.arcUniforms.uTime.value = state.time;
      assets.arcUniforms.uOpacity.value = m.chessOpacity * 0.92;
      assets.arcUniforms.uXray.value = state.xrayBlend;
      assets.arcUniforms.uChampagne.value.copy(state.moodPrimary);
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

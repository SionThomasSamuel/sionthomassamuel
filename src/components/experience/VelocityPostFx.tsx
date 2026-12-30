import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { WorldRuntimeState } from "./worldRuntime";

/* ============================================================================
   VELOCITY POST-FX OPTICAL PASS — THE OBSIDIAN MONOGRAPH
   Single clip-space GLSL pass inside the sole World.tsx <Canvas>:
     - Subtle neutral luminance-aware 35mm analog film grain (~0.022 strength)
     - Directional vertical-edge chromatic sheen driven by scroll velocity
       (zero radial pinwheel spokes / zero circular ring motifs)
     - Soft obsidian cinema edge vignette
     - Restrained champagne click / double-click resonance light wash
     - Mode-gated surgical cyan X-Ray CAD scan line & hairline corner brackets
   Zero extra dependencies, zero per-frame allocations, GLSL ES 1.0/WebGL2 safe.
   ============================================================================ */

export interface ResonancePulseState {
  value: number;
  x: number;
  y: number;
}

const postFxVertexShader = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const postFxFragmentShader = `
uniform float uTime;
uniform float uScrollVel;
uniform float uShock;
uniform vec2 uShockPos;
uniform float uResonance;
uniform vec2 uResonancePos;
uniform float uXray;
uniform float uAspect;
uniform vec3 uPrimary;
uniform vec3 uHighlight;
uniform vec3 uCyan;
uniform vec3 uVoidColor;
varying vec2 vUv;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 centered = vUv - 0.5;
  vec2 aspectCoord = vec2(centered.x * uAspect, centered.y);
  float dist = length(aspectCoord);
  float edgeMask = smoothstep(0.36, 1.04, dist);
  float absVel = clamp(abs(uScrollVel), 0.0, 1.8);

  // 1. Soft obsidian cinema vignette pulling focus gently toward center
  float vigAlpha = smoothstep(0.46, 1.18, dist) * 0.28;
  vec3 vigRgb = uVoidColor * vigAlpha;

  // 2. Subtle neutral luminance-aware 35mm film grain (~0.022 strength, zero muddy tint wash)
  float grainPhase = fract(uTime * 15.7);
  float gRaw = hash12(gl_FragCoord.xy + vec2(grainPhase * 317.0, grainPhase * 193.0)) - 0.5;
  float grainAlpha = abs(gRaw) * 0.044 * (0.55 + edgeMask * 0.6);
  vec3 grainRgb = gRaw > 0.0 ? uHighlight * grainAlpha * 0.32 : uVoidColor * grainAlpha;

  // 3. Directional edge chromatic dispersion strictly hugging left/right margins (zero radial spokes)
  float speedAmt = smoothstep(0.08, 1.35, absVel);
  float xEdge = smoothstep(0.32, 0.5, abs(centered.x));
  float flowY = vUv.y * 2.2 - uScrollVel * 0.65 + uTime * 0.18;
  float sBase = sin(flowY * 3.14159);
  float bandBase = exp(-(sBase * sBase) * 1.8);
  float dispShift = 0.04 * (speedAmt + uResonance * 0.5);
  float sR = sin((flowY + dispShift) * 3.14159);
  float sB = sin((flowY - dispShift) * 3.14159);
  float dispR = exp(-(sR * sR) * 2.4);
  float dispB = exp(-(sB * sB) * 2.4);
  float chromaGain = (speedAmt * 0.16 + uResonance * 0.08) * xEdge;
  vec3 dispTint = mix(uPrimary, uCyan, 0.22 + uXray * 0.72);
  vec3 chromaRgb = vec3(dispR * 1.05, bandBase * 0.88, dispB * 1.08) * dispTint * chromaGain;
  float chromaAlpha = clamp((dispR + bandBase + dispB) * 0.08 * chromaGain, 0.0, 0.16);

  // 4. Restrained champagne click / double-click resonance light wash (soft gaussian, no harsh rings)
  vec2 resUv = vec2(uResonancePos.x * 0.5 + 0.5, -uResonancePos.y * 0.5 + 0.5);
  vec2 shockUv = vec2(uShockPos.x * 0.5 + 0.5, -uShockPos.y * 0.5 + 0.5);
  float dShock = length(vec2((vUv.x - shockUv.x) * uAspect, vUv.y - shockUv.y));
  float dRes = length(vec2((vUv.x - resUv.x) * uAspect, vUv.y - resUv.y));

  float clickGlow = exp(-dShock * dShock * 8.5) * uShock * 0.14;
  float rw = (dRes - (1.0 - uResonance) * 1.25) * 3.2;
  float resWave = exp(-(rw * rw)) * uResonance * 0.18;
  float vigBloom = edgeMask * (uShock * 0.08 + uResonance * 0.22);
  vec3 bloomTint = mix(uPrimary, uCyan, uXray * 0.84);
  float bloomWeight = clickGlow + resWave + vigBloom;
  vec3 bloomRgb = bloomTint * bloomWeight + uHighlight * resWave * 0.18;
  float bloomAlpha = clamp(bloomWeight * 0.58, 0.0, 0.26);

  // 5. Surgical X-Ray CAD blueprint overlay (strictly active when xrayMode is ON)
  float xraySignal = 0.0;
  vec3 xrayRgb = vec3(0.0);
  if (uXray > 0.005) {
    float laserY = fract(1.0 - uTime * 0.18);
    float laserD = (vUv.y - laserY) * 220.0;
    float laserLine = exp(-(laserD * laserD));
    float scanTail = smoothstep(0.09, 0.0, vUv.y - laserY) * step(laserY, vUv.y) * 0.15;

    vec2 corner = min(vUv, 1.0 - vUv);
    float cxScaled = corner.x * uAspect;
    float pad = 0.026;
    float bLen = 0.052;
    float thick = 0.0016;
    float hBar = (1.0 - smoothstep(0.0, thick, abs(corner.y - pad))) * step(pad, cxScaled) * (1.0 - step(pad + bLen, cxScaled));
    float vBar = (1.0 - smoothstep(0.0, thick, abs(cxScaled - pad))) * step(pad, corner.y) * (1.0 - step(pad + bLen, corner.y));
    float brackets = max(hBar, vBar);

    float subtleScan = (0.5 + 0.5 * sin(vUv.y * 320.0)) * 0.014;
    xraySignal = (laserLine * 0.26 + scanTail + brackets * 0.58 + subtleScan + edgeMask * 0.1) * uXray;
    xrayRgb = uCyan * xraySignal + uHighlight * laserLine * 0.16 * uXray;
  }

  float outAlpha = clamp(vigAlpha + grainAlpha + chromaAlpha + bloomAlpha + xraySignal * 0.48, 0.0, 0.46);
  if (outAlpha < 0.002) discard;

  vec3 outRgb = (vigRgb + grainRgb + chromaRgb + bloomRgb + xrayRgb) / max(outAlpha, 0.002);
  gl_FragColor = vec4(outRgb, outAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export default function VelocityPostFx({
  runtime,
  resonanceRef,
  reduce,
}: {
  runtime: React.RefObject<WorldRuntimeState>;
  resonanceRef: React.RefObject<ResonancePulseState>;
  reduce: boolean;
}) {
  const fx = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(2, 2);
    const uniforms = {
      uTime: { value: 0 },
      uScrollVel: { value: 0 },
      uShock: { value: 0 },
      uShockPos: { value: new THREE.Vector2(0, 0) },
      uResonance: { value: 0 },
      uResonancePos: { value: new THREE.Vector2(0, 0) },
      uXray: { value: 0 },
      uAspect: { value: 1.6 },
      uPrimary: { value: runtime.current.moodPrimary.clone() },
      uHighlight: { value: runtime.current.moodHighlight.clone() },
      uCyan: { value: runtime.current.cyan.clone() },
      uVoidColor: { value: runtime.current.voidColor.clone() },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: postFxVertexShader,
      fragmentShader: postFxFragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    return { geometry, material, uniforms };
  }, [runtime]);

  useEffect(() => {
    return () => {
      fx.geometry.dispose();
      fx.material.dispose();
    };
  }, [fx]);

  useFrame(({ size }) => {
    if (reduce || (typeof document !== "undefined" && document.hidden)) return;
    const state = runtime.current;
    const res = resonanceRef.current;
    fx.uniforms.uTime.value = state.time;
    fx.uniforms.uScrollVel.value = state.scrollVel;
    fx.uniforms.uShock.value = state.shock;
    fx.uniforms.uShockPos.value.set(state.shockX, state.shockY);
    fx.uniforms.uResonance.value = res.value;
    fx.uniforms.uResonancePos.value.set(res.x, res.y);
    fx.uniforms.uXray.value = state.xrayBlend;
    fx.uniforms.uAspect.value = size.width / Math.max(size.height, 1);
    fx.uniforms.uPrimary.value.copy(state.moodPrimary);
    fx.uniforms.uHighlight.value.copy(state.moodHighlight);
    fx.uniforms.uCyan.value.copy(state.cyan);
    fx.uniforms.uVoidColor.value.copy(state.voidColor);
  });

  return (
    <mesh
      geometry={fx.geometry}
      material={fx.material}
      frustumCulled={false}
      renderOrder={999}
    />
  );
}

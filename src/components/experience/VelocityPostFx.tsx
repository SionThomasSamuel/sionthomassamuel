import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { WorldRuntimeState } from "./worldRuntime";

/* ============================================================================
   VELOCITY POST-FX OVERLAY PASS — ROUND 6 (REFINED CINEMA)
   Full-screen clip-space GLSL pass inside the single World.tsx <Canvas>:
     - Subtle luminance-aware 35mm analog film grain (~0.028 strength)
     - Liquid directional velocity chromatic prism split along viewport edges
     - Warm champagne click / double-click resonance vignette bloom (no harsh rings)
     - Surgical cyan X-Ray blueprint pass (thin scan sweep + hairline corner brackets)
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
uniform vec3 uCyan;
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
  float edgeMask = smoothstep(0.32, 0.92, dist);
  float absVel = clamp(abs(uScrollVel), 0.0, 1.8);

  // 1. Subtle 35mm analog film grain (~0.028 strength, animated per frame phase)
  float grainPhase = fract(uTime * 17.3);
  float grain = (hash12(gl_FragCoord.xy + vec2(grainPhase * 317.0, grainPhase * 193.0)) - 0.5) * 2.0;
  float grainAlpha = abs(grain) * 0.028 * (0.65 + edgeMask * 0.55);
  vec3 grainCol = grain > 0.0 ? vec3(0.92, 0.9, 0.85) : vec3(0.02, 0.022, 0.03);

  // 2. Liquid velocity chromatic prism split strictly hugging outer margins
  float speedAmt = smoothstep(0.05, 1.25, absVel);
  float angle = atan(centered.y, centered.x + 0.0001);
  float prismSep = 0.022 * speedAmt + uResonance * 0.028;
  float waveR = pow(max(0.0001, sin((angle + prismSep) * 24.0 + uTime * 2.6)), 8.0);
  float waveG = pow(max(0.0001, sin(angle * 24.0 + uTime * 2.6)), 8.0);
  float waveB = pow(max(0.0001, sin((angle - prismSep) * 24.0 + uTime * 2.6)), 8.0);
  float margin = smoothstep(0.42, 0.96, dist);
  float prismGain = (speedAmt * 0.72 + uResonance * 0.42) * margin;
  vec3 prismTint = mix(uPrimary, uCyan, 0.25 + uXray * 0.72);
  vec3 prismRgb = vec3(waveR, waveG * 0.9, waveB * 1.04) * prismTint * prismGain * 0.9;
  float prismAlpha = clamp((waveR + waveG + waveB) * 0.12 * prismGain, 0.0, 0.28);

  // 3. Warm champagne click / double-click resonance vignette bloom (soft, museum-grade)
  vec2 resUv = vec2(uResonancePos.x * 0.5 + 0.5, -uResonancePos.y * 0.5 + 0.5);
  vec2 shockUv = vec2(uShockPos.x * 0.5 + 0.5, -uShockPos.y * 0.5 + 0.5);
  float dShock = length(vec2((vUv.x - shockUv.x) * uAspect, vUv.y - shockUv.y));
  float dRes = length(vec2((vUv.x - resUv.x) * uAspect, vUv.y - resUv.y));

  float softClickGlow = exp(-dShock * dShock * 9.5) * uShock * 0.18;
  float rw = (dRes - (1.0 - uResonance) * 1.35) * 3.8;
  float softResWave = exp(-(rw * rw)) * uResonance * 0.24;
  float vigBloom = edgeMask * (uShock * 0.14 + uResonance * 0.34);
  vec3 bloomTint = mix(uPrimary, uCyan, uXray * 0.85);
  vec3 bloomRgb = bloomTint * (softClickGlow + softResWave + vigBloom) + vec3(0.98, 0.96, 0.9) * softResWave * 0.22;
  float bloomAlpha = clamp((softClickGlow * 0.65 + softResWave * 0.72 + vigBloom * 0.52), 0.0, 0.34);

  // 4. Surgical X-Ray CAD blueprint pass (strictly active when xrayMode is ON)
  float laserY = fract(1.0 - uTime * 0.2);
  float laserD = (vUv.y - laserY) * 210.0;
  float laserLine = exp(-(laserD * laserD));
  float scanTail = smoothstep(0.1, 0.0, vUv.y - laserY) * step(laserY, vUv.y) * 0.18;

  vec2 corner = min(vUv, 1.0 - vUv);
  float cxScaled = corner.x * uAspect;
  float pad = 0.026;
  float bLen = 0.056;
  float thick = 0.0018;
  float hBar = (1.0 - smoothstep(0.0, thick, abs(corner.y - pad))) * step(pad, cxScaled) * (1.0 - step(pad + bLen, cxScaled));
  float vBar = (1.0 - smoothstep(0.0, thick, abs(cxScaled - pad))) * step(pad, corner.y) * (1.0 - step(pad + bLen, corner.y));
  float brackets = max(hBar, vBar);

  float subtleScan = (0.5 + 0.5 * sin(vUv.y * 340.0)) * 0.018;
  float xraySignal = (laserLine * 0.28 + scanTail + brackets * 0.62 + subtleScan + edgeMask * 0.12) * uXray;
  vec3 xrayRgb = uCyan * xraySignal + vec3(0.9, 0.99, 1.0) * laserLine * 0.22 * uXray;

  // Composite: silky film grain + peripheral prism + warm vignette bloom + surgical X-Ray
  vec3 outRgb = grainCol * 0.55 + prismRgb + bloomRgb + xrayRgb;
  float outAlpha = clamp(grainAlpha + prismAlpha + bloomAlpha + xraySignal * 0.52, 0.0, 0.48);
  if (outAlpha < 0.002) discard;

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
      uCyan: { value: new THREE.Color("#67E8F9") },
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

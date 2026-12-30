/**
 * Studio-Grade Tactile Mechanical Audio Engine (100% Procedural Web Audio API)
 *
 * - Zero external audio assets (.mp3/.wav) — preserves 99/100 Lighthouse Performance.
 * - Lazily initializes and resumes a single AudioContext on the first user gesture
 *   (pointerdown/keydown), persisting mute preference in localStorage.
 * - Anti-clipping mastering pipeline:
 *     Voice -> [Optional StereoPanner] -> Master Low-Pass BiquadFilter (4200 Hz)
 *           -> DynamicsCompressor (-18 dB, ratio 6) -> Master Gain (0.28) -> Destination
 * - Pre-generates reusable white & pink noise AudioBuffers once on initialization
 *   (zero per-interaction buffer allocations / GC stutters).
 * - Adds subtle organic micro-variation (±3% pitch detune, ±8% gain jitter) on every trigger.
 */

import { updateSceneState } from "@/types/sceneState";

const STORAGE_SFX = "sts-audio-sfx";
const MIN_GAIN = 0.0001;
const MASTER_GAIN = 0.28;
const MASTER_LOWPASS_HZ = 4200;
const CONFIRM_DEBOUNCE_MS = 40;
const CHAPTER_SHIFT_COOLDOWN_MS = 260;
const MICRO_CLICK_COOLDOWN_MS = 24;
const HARMONIC_HOVER_COOLDOWN_MS = 140;
const SHOCKWAVE_COOLDOWN_MS = 180;
const DOUBLE_SHOCKWAVE_COOLDOWN_MS = 320;
const XRAY_TOGGLE_COOLDOWN_MS = 120;
const KEY_JUMP_COOLDOWN_MS = 80;
const INTERACTIVE_SELECTOR = 'button, a, [role="tab"], [data-cursor]';
/** D-major pentatonic harmonic hover palette (D4, F#4, A4, B4, D5, E5). */
const PENTATONIC_HOVER_FREQS = [293.66, 369.99, 440.0, 493.88, 587.33, 659.25] as const;
/** D-major pentatonic key-jump scale across keys 1–8 (D3, E3, F#3, A3, B3, D4, E4, F#4). */
const KEY_JUMP_FREQS = [146.83, 164.81, 185.0, 220.0, 246.94, 293.66, 329.63, 369.99] as const;

export type SoundState = {
  sfxEnabled: boolean;
  unlocked: boolean;
  /** Convenience alias matching sfxEnabled. */
  enabled: boolean;
};

type AudioRig = {
  ctx: AudioContext;
  masterFilter: BiquadFilterNode;
  compressor: DynamicsCompressorNode;
  masterGain: GainNode;
  whiteNoiseBuffer: AudioBuffer;
  pinkNoiseBuffer: AudioBuffer;
};

const engine = {
  rig: null as AudioRig | null,
  sfxEnabled: true,
  prefsLoaded: false,
  unlocked: false,
  listeners: new Set<(state: SoundState) => void>(),
  audioPulseListeners: new Set<(intensity: number) => void>(),
  lastConfirmAt: 0,
  lastSwitchAt: 0,
  lastChessAt: 0,
  lastChapterTickAt: 0,
  lastChapterShiftAt: 0,
  lastMicroClickAt: 0,
  lastHarmonicHoverAt: 0,
  lastShockwaveAt: 0,
  lastDoubleShockwaveAt: 0,
  lastXrayToggleAt: 0,
  lastKeyJumpAt: 0,
  harmonicStep: 0,
};

function emitAudioPulse(intensity: number) {
  if (engine.audioPulseListeners.size === 0) return;
  const clamped = Math.max(0, Math.min(1, intensity));
  engine.audioPulseListeners.forEach((listener) => {
    try {
      listener(clamped);
    } catch {
      // Never let UI pulse subscribers disrupt audio playback
    }
  });
}

export function subscribeAudioPulse(listener: (intensity: number) => void): () => void {
  engine.audioPulseListeners.add(listener);
  return () => {
    engine.audioPulseListeners.delete(listener);
  };
}

function syncSceneSfxState() {
  try {
    updateSceneState({ sfxEnabled: engine.sfxEnabled });
  } catch {
    // Ignore if scene state sync is unavailable
  }
}

function readStoredFlag(key: string, fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    if (value === "0" || value === "false") return false;
    if (value === "1" || value === "true") return true;
  } catch {
    // Ignore restricted storage environments
  }
  return fallback;
}

function writeStoredFlag(key: string, value: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // Ignore restricted storage environments
  }
}

function clampPan(pan?: number): number {
  if (pan === undefined || Number.isNaN(pan)) return 0;
  return Math.max(-0.65, Math.min(0.65, pan));
}

function panFromClientX(clientX: number): number {
  if (typeof window === "undefined" || window.innerWidth <= 0) return 0;
  return clampPan((clientX / window.innerWidth) * 2 - 1);
}

/** Organic ±3% pitch variation so repeated triggers sound like real hardware. */
function jitterPitch(hz: number): number {
  const factor = 1 + (Math.random() * 2 - 1) * 0.03;
  return Math.max(24, hz * factor);
}

/** Organic ±8% amplitude variation so repeated triggers never feel robotic. */
function jitterGain(gain: number): number {
  const factor = 1 + (Math.random() * 2 - 1) * 0.08;
  return Math.max(MIN_GAIN, gain * factor);
}

/** Pre-generate a reusable 1-second white noise buffer once on AudioContext init. */
function buildWhiteNoiseBuffer(ctx: AudioContext, seconds = 1.0): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/** Pre-generate a reusable 1-second Paul Kellet 1/f pink noise buffer once on init. */
function buildPinkNoiseBuffer(ctx: AudioContext, seconds = 1.0): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
    data[i] = Math.max(-1, Math.min(1, pink));
  }
  return buffer;
}

function ensurePrefsLoaded() {
  if (engine.prefsLoaded) return;
  engine.prefsLoaded = true;
  engine.sfxEnabled = readStoredFlag(STORAGE_SFX, true);
}

function getSnapshot(): SoundState {
  ensurePrefsLoaded();
  return {
    sfxEnabled: engine.sfxEnabled,
    unlocked: engine.unlocked,
    enabled: engine.sfxEnabled,
  };
}

function emit() {
  const snap = getSnapshot();
  engine.listeners.forEach((fn) => fn(snap));
}

function isAudioAllowed(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  const ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Boolean(ctor);
}

function ensureRig(): AudioRig | null {
  if (!isAudioAllowed()) return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!engine.rig) {
    const ctx = new Ctor();

    // Master low-pass roll-off at 4200Hz for warm acoustic cohesion
    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = "lowpass";
    masterFilter.frequency.value = MASTER_LOWPASS_HZ;
    masterFilter.Q.value = 0.7;

    // Anti-clipping bus dynamics compressor (threshold: -18dB, ratio: 6)
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 12;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.12;

    // Master output gain (0.28 active / 0 muted)
    const masterGain = ctx.createGain();
    masterGain.gain.value = engine.sfxEnabled ? MASTER_GAIN : 0;

    masterFilter.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Pre-generate reusable white & pink noise buffers once on initialization
    const whiteNoiseBuffer = buildWhiteNoiseBuffer(ctx, 1.0);
    const pinkNoiseBuffer = buildPinkNoiseBuffer(ctx, 1.0);

    engine.rig = {
      ctx,
      masterFilter,
      compressor,
      masterGain,
      whiteNoiseBuffer,
      pinkNoiseBuffer,
    };
  }

  return engine.rig;
}

function rampMasterGain(ctx: AudioContext, gainNode: GainNode, target: number, duration = 0.09) {
  const now = ctx.currentTime;
  gainNode.gain.cancelScheduledValues(now);
  gainNode.gain.setValueAtTime(Math.max(gainNode.gain.value, MIN_GAIN), now);
  if (target <= MIN_GAIN) {
    gainNode.gain.exponentialRampToValueAtTime(MIN_GAIN, now + duration);
    gainNode.gain.setValueAtTime(0, now + duration + 0.015);
  } else {
    gainNode.gain.linearRampToValueAtTime(target, now + duration);
  }
}

function connectVoiceOutput(rig: AudioRig, pan = 0): AudioNode {
  const clamped = clampPan(pan);
  if (typeof rig.ctx.createStereoPanner === "function" && Math.abs(clamped) > 0.015) {
    const panner = rig.ctx.createStereoPanner();
    panner.pan.value = clamped;
    panner.connect(rig.masterFilter);
    return panner;
  }
  return rig.masterFilter;
}

function getReadyRig(allowResume = true): AudioRig | null {
  ensurePrefsLoaded();
  if (!engine.sfxEnabled || !engine.unlocked) return null;
  const rig = engine.rig ?? (allowResume ? ensureRig() : null);
  if (!rig) return null;
  if (rig.ctx.state === "suspended") {
    if (!allowResume) return null;
    void rig.ctx.resume();
  }
  return rig;
}

/** Helper to trigger a pre-generated noise burst without allocating buffers. */
function triggerNoiseBurst(
  rig: AudioRig,
  dest: AudioNode,
  opts: {
    kind: "white" | "pink";
    when?: number;
    duration: number;
    peak: number;
    filterType: BiquadFilterType;
    frequency: number;
    frequencyEnd?: number;
    q?: number;
    attack?: number;
  },
) {
  const { ctx } = rig;
  const buffer = opts.kind === "white" ? rig.whiteNoiseBuffer : rig.pinkNoiseBuffer;
  const t = ctx.currentTime + (opts.when ?? 0);

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const maxOffset = Math.max(0.01, buffer.duration - opts.duration - 0.03);
  const offset = Math.random() * maxOffset;

  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType;
  filter.Q.value = opts.q ?? 1.0;
  filter.frequency.setValueAtTime(jitterPitch(opts.frequency), t);
  if (opts.frequencyEnd !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(jitterPitch(opts.frequencyEnd), t + opts.duration);
  }

  const gain = ctx.createGain();
  const attack = Math.min(opts.attack ?? 0.001, opts.duration * 0.35);
  const peak = jitterGain(opts.peak);
  gain.gain.setValueAtTime(MIN_GAIN, t);
  gain.gain.linearRampToValueAtTime(peak, t + attack);
  gain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + opts.duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  src.start(t, offset, opts.duration + 0.015);
}

/* ============================================================================
   BESPOKE MECHANICAL & ACOUSTIC CLICK / ACTION SOUND PROFILES (NO HOVER SFX)
   ============================================================================ */

/**
 * 1. Rotary / Tab Mechanical Switch
 * Tactile damped relay detent combining a 280Hz -> 110Hz sine thump (24ms)
 * + bandpass-filtered (1400Hz, Q: 3.5) noise snap (18ms).
 */
function synthesizeMechanicalSwitch(rig: AudioRig, pan = 0) {
  const { ctx } = rig;
  const dest = connectVoiceOutput(rig, pan);
  const t = ctx.currentTime;

  // 24ms damped machined relay sine thump (245Hz -> 96Hz)
  const thump = ctx.createOscillator();
  thump.type = "sine";
  thump.frequency.setValueAtTime(jitterPitch(245), t);
  thump.frequency.exponentialRampToValueAtTime(jitterPitch(96), t + 0.024);

  const thumpGain = ctx.createGain();
  thumpGain.gain.setValueAtTime(MIN_GAIN, t);
  thumpGain.gain.linearRampToValueAtTime(jitterGain(0.42), t + 0.0022);
  thumpGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.024);

  thump.connect(thumpGain);
  thumpGain.connect(dest);
  thump.start(t);
  thump.stop(t + 0.032);

  // 18ms warm bandpass-filtered (1180Hz, Q: 2.8) Leica-shutter detent snap
  triggerNoiseBurst(rig, dest, {
    kind: "pink",
    duration: 0.018,
    peak: 0.26,
    filterType: "bandpass",
    frequency: 1180,
    q: 2.8,
    attack: 0.0014,
  });
}

/**
 * 3. Weighted Rosewood Chess Snap
 * Authentic acoustic wood impact combining a warm 145Hz -> 72Hz resonant body thud (55ms)
 * with a delayed (6ms offset) 1250Hz crisp contact transient (16ms).
 */
function synthesizeChessSnap(rig: AudioRig, isCapture = false, pan = 0) {
  const { ctx } = rig;
  const dest = connectVoiceOutput(rig, pan);
  const t = ctx.currentTime;
  const weightBoost = isCapture ? 1.18 : 1.0;

  // Warm 145Hz -> 72Hz resonant rosewood body thud (55ms)
  const body = ctx.createOscillator();
  body.type = "sine";
  body.frequency.setValueAtTime(jitterPitch(145), t);
  body.frequency.exponentialRampToValueAtTime(jitterPitch(72), t + 0.055);

  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(MIN_GAIN, t);
  bodyGain.gain.linearRampToValueAtTime(jitterGain(0.58 * weightBoost), t + 0.0025);
  bodyGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.055);

  body.connect(bodyGain);
  bodyGain.connect(dest);
  body.start(t);
  body.stop(t + 0.068);

  // Subtle wood body harmonic knock
  const overtone = ctx.createOscillator();
  overtone.type = "triangle";
  overtone.frequency.setValueAtTime(jitterPitch(310), t);
  overtone.frequency.exponentialRampToValueAtTime(jitterPitch(155), t + 0.032);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(MIN_GAIN, t);
  overtoneGain.gain.linearRampToValueAtTime(jitterGain(0.16 * weightBoost), t + 0.0015);
  overtoneGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.032);

  overtone.connect(overtoneGain);
  overtoneGain.connect(dest);
  overtone.start(t);
  overtone.stop(t + 0.042);

  // Delayed (6ms offset) 1250Hz crisp contact transient (16ms)
  triggerNoiseBurst(rig, dest, {
    kind: "pink",
    when: 0.006,
    duration: 0.016,
    peak: 0.42 * weightBoost,
    filterType: "bandpass",
    frequency: 1250,
    q: 2.6,
    attack: 0.001,
  });

  if (isCapture) {
    // Secondary captured-piece settle clack 26ms later
    triggerNoiseBurst(rig, dest, {
      kind: "pink",
      when: 0.026,
      duration: 0.018,
      peak: 0.24,
      filterType: "bandpass",
      frequency: 980,
      q: 2.2,
      attack: 0.0012,
    });
  }
}

/**
 * 4A. Modal / Prologue Sheet Unfold
 * Restrained, warm fifth-interval harmonic swell (523.25Hz C5 + 783.99Hz G5 soft sine
 * oscillators through a 1600Hz low-pass filter, 160ms smooth exponential decay).
 */
function synthesizeDrawerChime(rig: AudioRig) {
  const { ctx } = rig;
  const dest = connectVoiceOutput(rig, 0);
  const t = ctx.currentTime;

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(1600, t);
  lp.Q.value = 0.7;
  lp.connect(dest);

  const notes = [
    { freq: 523.25, peak: 0.24, offset: 0 }, // C5
    { freq: 783.99, peak: 0.19, offset: 0.014 }, // G5 (warm fifth)
  ];

  notes.forEach(({ freq, peak, offset }) => {
    const start = t + offset;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(jitterPitch(freq), start);

    const g = ctx.createGain();
    g.gain.setValueAtTime(MIN_GAIN, start);
    g.gain.linearRampToValueAtTime(jitterGain(peak), start + 0.012);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, start + 0.16);

    osc.connect(g);
    g.connect(lp);
    osc.start(start);
    osc.stop(start + 0.175);
  });
}

/**
 * 4B. Modal / Prologue Sheet Close
 * Softer reverse-pitched close tick (783.99Hz -> 523.25Hz damped gentle decay).
 */
function synthesizeDrawerClose(rig: AudioRig) {
  const { ctx } = rig;
  const dest = connectVoiceOutput(rig, 0);
  const t = ctx.currentTime;

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(1400, t);
  lp.Q.value = 0.7;
  lp.connect(dest);

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(jitterPitch(783.99), t);
  osc.frequency.exponentialRampToValueAtTime(jitterPitch(523.25), t + 0.095);

  const g = ctx.createGain();
  g.gain.setValueAtTime(MIN_GAIN, t);
  g.gain.linearRampToValueAtTime(jitterGain(0.16), t + 0.008);
  g.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.105);

  osc.connect(g);
  g.connect(lp);
  osc.start(t);
  osc.stop(t + 0.12);

  // Crisp soft latch close micro-tick
  triggerNoiseBurst(rig, dest, {
    kind: "pink",
    duration: 0.01,
    peak: 0.12,
    filterType: "bandpass",
    frequency: 1100,
    q: 2.0,
    attack: 0.001,
  });
}

/**
 * 5. Action Confirmation / Copy Pulse
 * Clean, subtle double-tick (1200Hz + 1800Hz, 35ms apart).
 */
function synthesizeConfirmPulse(rig: AudioRig, pan = 0) {
  const { ctx } = rig;
  const dest = connectVoiceOutput(rig, pan);
  const t = ctx.currentTime;

  const ticks = [
    { freq: 1080, offset: 0, peak: 0.19, dur: 0.022 },
    { freq: 1620, offset: 0.035, peak: 0.16, dur: 0.026 },
  ];

  ticks.forEach(({ freq, offset, peak, dur }) => {
    const start = t + offset;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(jitterPitch(freq), start);

    const g = ctx.createGain();
    g.gain.setValueAtTime(MIN_GAIN, start);
    g.gain.linearRampToValueAtTime(jitterGain(peak), start + 0.0022);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, start + dur);

    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  });

  // Subtle warm tactile transient on initial actuation
  triggerNoiseBurst(rig, dest, {
    kind: "white",
    duration: 0.005,
    peak: 0.07,
    filterType: "highpass",
    frequency: 2200,
    q: 0.8,
    attack: 0.0009,
  });
}

/**
 * 6. Chapter Shift Sub-Bass Swell & Air Sweep
 * Warm 58Hz -> 40Hz damped sine swell scaled gently by chapter index,
 * layered with a faint bandpass-filtered pink-noise air sweep and subtle stereo drift.
 */
function synthesizeChapterShift(rig: AudioRig, chapterIndex?: number | undefined, pan?: number | undefined) {
  const { ctx } = rig;
  const clampedIdx =
    typeof chapterIndex === "number" && Number.isFinite(chapterIndex)
      ? Math.max(0, Math.min(7, chapterIndex))
      : 0;
  const resolvedPan = pan === undefined ? (clampedIdx % 2 === 0 ? -0.14 : 0.14) : pan;
  const dest = connectVoiceOutput(rig, resolvedPan);
  const t = ctx.currentTime;
  const freqLift = clampedIdx * 1.8;

  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(jitterPitch(58 + freqLift), t);
  sub.frequency.exponentialRampToValueAtTime(jitterPitch(40 + freqLift * 0.65), t + 0.32);

  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(MIN_GAIN, t);
  subGain.gain.linearRampToValueAtTime(jitterGain(0.24), t + 0.028);
  subGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.34);

  sub.connect(subGain);
  subGain.connect(dest);
  sub.start(t);
  sub.stop(t + 0.36);

  // Faint filtered air sweep for cinema-grade depth
  triggerNoiseBurst(rig, dest, {
    kind: "pink",
    duration: 0.28,
    peak: 0.042,
    filterType: "bandpass",
    frequency: 280 + clampedIdx * 18,
    frequencyEnd: 860 + clampedIdx * 42,
    q: 1.35,
    attack: 0.042,
  });
}

/**
 * 7. Precision Micro-Click Detent
 * Ultra-crisp, warm 14ms damped impulse for filter pills, tabs, and HUD toggles.
 */
function synthesizeMicroClick(rig: AudioRig, pan = 0) {
  const { ctx } = rig;
  const dest = connectVoiceOutput(rig, pan);
  const t = ctx.currentTime;

  const impulse = ctx.createOscillator();
  impulse.type = "sine";
  impulse.frequency.setValueAtTime(jitterPitch(1560), t);
  impulse.frequency.exponentialRampToValueAtTime(jitterPitch(720), t + 0.014);

  const impulseGain = ctx.createGain();
  impulseGain.gain.setValueAtTime(MIN_GAIN, t);
  impulseGain.gain.linearRampToValueAtTime(jitterGain(0.17), t + 0.0014);
  impulseGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.014);

  impulse.connect(impulseGain);
  impulseGain.connect(dest);
  impulse.start(t);
  impulse.stop(t + 0.02);

  triggerNoiseBurst(rig, dest, {
    kind: "white",
    duration: 0.009,
    peak: 0.12,
    filterType: "bandpass",
    frequency: 2550,
    q: 2.3,
    attack: 0.0009,
  });
}

/**
 * 8. Harmonic Pentatonic Hover Ping
 * Whisper-quiet pure sine ping cycling through D4/F#4/A4/B4/D5/E5 (~0.032 peak)
 * with subtle note-position stereo spread.
 * Never initializes or allocates AudioContext prior to user gesture.
 */
function synthesizeHarmonicHover(rig: AudioRig, pan?: number | undefined) {
  const { ctx } = rig;
  const index = engine.harmonicStep % PENTATONIC_HOVER_FREQS.length;
  engine.harmonicStep = (engine.harmonicStep + 1 + (Math.random() > 0.65 ? 1 : 0)) % PENTATONIC_HOVER_FREQS.length;
  const baseFreq = PENTATONIC_HOVER_FREQS[index] ?? 440.0;
  const spread = ((index / Math.max(1, PENTATONIC_HOVER_FREQS.length - 1)) * 2 - 1) * 0.28;
  const dest = connectVoiceOutput(rig, pan === undefined ? spread : pan);
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(jitterPitch(baseFreq), t);

  const g = ctx.createGain();
  g.gain.setValueAtTime(MIN_GAIN, t);
  g.gain.linearRampToValueAtTime(jitterGain(0.032), t + 0.007);
  g.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.185);

  osc.connect(g);
  g.connect(dest);
  osc.start(t);
  osc.stop(t + 0.2);
}

/**
 * 9. Viewport Shockwave Impact
 * Punchy, refined sub-bass drop (68Hz -> 32Hz sine) + low triangle kick
 * + filtered shimmering glass pink/white noise decay.
 */
function synthesizeShockwave(rig: AudioRig, pan = 0) {
  const { ctx } = rig;
  const dest = connectVoiceOutput(rig, pan);
  const t = ctx.currentTime;

  // Primary 68Hz -> 32Hz sub-bass drop
  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(jitterPitch(68), t);
  sub.frequency.exponentialRampToValueAtTime(jitterPitch(32), t + 0.36);

  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(MIN_GAIN, t);
  subGain.gain.linearRampToValueAtTime(jitterGain(0.34), t + 0.004);
  subGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.42);

  sub.connect(subGain);
  subGain.connect(dest);
  sub.start(t);
  sub.stop(t + 0.44);

  // Subtle mid-bass punch harmonic for clarity on compact laptop/mobile speakers
  const punch = ctx.createOscillator();
  punch.type = "triangle";
  punch.frequency.setValueAtTime(jitterPitch(156), t);
  punch.frequency.exponentialRampToValueAtTime(jitterPitch(54), t + 0.1);

  const punchGain = ctx.createGain();
  punchGain.gain.setValueAtTime(MIN_GAIN, t);
  punchGain.gain.linearRampToValueAtTime(jitterGain(0.085), t + 0.003);
  punchGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.11);

  punch.connect(punchGain);
  punchGain.connect(dest);
  punch.start(t);
  punch.stop(t + 0.125);

  // Shimmering glass-tail pink-noise bandpass sweep
  triggerNoiseBurst(rig, dest, {
    kind: "pink",
    duration: 0.34,
    peak: 0.068,
    filterType: "bandpass",
    frequency: 1400,
    frequencyEnd: 3800,
    q: 2.6,
    attack: 0.018,
  });

  // Delicate high shimmer transient
  triggerNoiseBurst(rig, dest, {
    kind: "white",
    when: 0.012,
    duration: 0.19,
    peak: 0.036,
    filterType: "highpass",
    frequency: 3100,
    q: 1.1,
    attack: 0.008,
  });
}

/**
 * 10. Cyber-Telemetry X-Ray Toggle
 * Power-up: rising resonant bandpass sweep + twin crystalline sine pings (L->R).
 * Power-down: falling resonant bandpass sweep + descending muted sine drop.
 */
function synthesizeXrayToggle(rig: AudioRig, enabled: boolean) {
  const { ctx } = rig;
  const centerDest = connectVoiceOutput(rig, 0);
  const t = ctx.currentTime;

  if (enabled) {
    // Rising resonant telemetry sweep
    triggerNoiseBurst(rig, centerDest, {
      kind: "pink",
      duration: 0.26,
      peak: 0.11,
      filterType: "bandpass",
      frequency: 260,
      frequencyEnd: 2400,
      q: 4.2,
      attack: 0.02,
    });

    // Grounding low lock-in rise
    const lock = ctx.createOscillator();
    lock.type = "sine";
    lock.frequency.setValueAtTime(jitterPitch(78), t);
    lock.frequency.exponentialRampToValueAtTime(jitterPitch(132), t + 0.11);

    const lockGain = ctx.createGain();
    lockGain.gain.setValueAtTime(MIN_GAIN, t);
    lockGain.gain.linearRampToValueAtTime(jitterGain(0.14), t + 0.012);
    lockGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.125);

    lock.connect(lockGain);
    lockGain.connect(centerDest);
    lock.start(t);
    lock.stop(t + 0.14);

    // Twin crystalline stereo pings (A5 -> E6)
    const pings = [
      { freq: 880.0, offset: 0.055, peak: 0.13, dur: 0.18, pan: -0.22 },
      { freq: 1318.51, offset: 0.115, peak: 0.11, dur: 0.22, pan: 0.22 },
    ];
    pings.forEach(({ freq, offset, peak, dur, pan }) => {
      const start = t + offset;
      const out = connectVoiceOutput(rig, pan);
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(jitterPitch(freq), start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(MIN_GAIN, start);
      g.gain.linearRampToValueAtTime(jitterGain(peak), start + 0.008);
      g.gain.exponentialRampToValueAtTime(MIN_GAIN, start + dur);

      osc.connect(g);
      g.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  } else {
    // Falling resonant power-down sweep
    triggerNoiseBurst(rig, centerDest, {
      kind: "pink",
      duration: 0.22,
      peak: 0.095,
      filterType: "bandpass",
      frequency: 2100,
      frequencyEnd: 220,
      q: 3.8,
      attack: 0.008,
    });

    // Descending muted sine drop
    const drop = ctx.createOscillator();
    drop.type = "sine";
    drop.frequency.setValueAtTime(jitterPitch(1046.5), t);
    drop.frequency.exponentialRampToValueAtTime(jitterPitch(440.0), t + 0.16);

    const dropGain = ctx.createGain();
    dropGain.gain.setValueAtTime(MIN_GAIN, t);
    dropGain.gain.linearRampToValueAtTime(jitterGain(0.095), t + 0.006);
    dropGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.175);

    drop.connect(dropGain);
    dropGain.connect(centerDest);
    drop.start(t);
    drop.stop(t + 0.19);

    // Subtle low power-down settle tick
    const settle = ctx.createOscillator();
    settle.type = "sine";
    settle.frequency.setValueAtTime(jitterPitch(118), t + 0.02);
    settle.frequency.exponentialRampToValueAtTime(jitterPitch(48), t + 0.14);

    const settleGain = ctx.createGain();
    settleGain.gain.setValueAtTime(MIN_GAIN, t + 0.02);
    settleGain.gain.linearRampToValueAtTime(jitterGain(0.15), t + 0.028);
    settleGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.145);

    settle.connect(settleGain);
    settleGain.connect(centerDest);
    settle.start(t + 0.02);
    settle.stop(t + 0.16);
  }
}

/**
 * 11. Double-Click Cathedral Resonance Chord
 * Lush 3-voice bloom: warm 55Hz -> 28Hz sub-bass drop + soft fifth (164.81Hz / 246.94Hz)
 * sine shimmer with subtle octave halo + sweeping airy crystalline tail.
 */
function synthesizeDoubleShockwave(rig: AudioRig, pan = 0) {
  const { ctx } = rig;
  const centerDest = connectVoiceOutput(rig, pan);
  const t = ctx.currentTime;

  // Voice 1: warm 55Hz -> 28Hz sub-bass bloom
  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(jitterPitch(55), t);
  sub.frequency.exponentialRampToValueAtTime(jitterPitch(28), t + 0.72);

  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(MIN_GAIN, t);
  subGain.gain.linearRampToValueAtTime(jitterGain(0.36), t + 0.018);
  subGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.84);

  sub.connect(subGain);
  subGain.connect(centerDest);
  sub.start(t);
  sub.stop(t + 0.86);

  // Voice 2: lush soft fifth sine shimmer (164.81Hz E3 + 246.94Hz B3 + whisper E4 halo)
  const chord = [
    { freq: 164.81, peak: 0.11, pan: clampPan(pan - 0.28), delay: 0.012, dur: 0.88 },
    { freq: 246.94, peak: 0.095, pan: clampPan(pan + 0.28), delay: 0.028, dur: 0.92 },
    { freq: 329.63, peak: 0.032, pan: clampPan(pan), delay: 0.045, dur: 0.76 },
  ];
  chord.forEach(({ freq, peak, pan: voicePan, delay, dur }) => {
    const start = t + delay;
    const out = connectVoiceOutput(rig, voicePan);
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(jitterPitch(freq), start);

    const g = ctx.createGain();
    g.gain.setValueAtTime(MIN_GAIN, start);
    g.gain.linearRampToValueAtTime(jitterGain(peak), start + 0.038);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, start + dur);

    osc.connect(g);
    g.connect(out);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  });

  // Voice 3: sweeping airy crystalline tail
  triggerNoiseBurst(rig, centerDest, {
    kind: "pink",
    duration: 0.72,
    peak: 0.075,
    filterType: "bandpass",
    frequency: 900,
    frequencyEnd: 4000,
    q: 2.1,
    attack: 0.06,
  });

  triggerNoiseBurst(rig, centerDest, {
    kind: "white",
    when: 0.04,
    duration: 0.48,
    peak: 0.032,
    filterType: "highpass",
    frequency: 3200,
    q: 1.0,
    attack: 0.035,
  });
}

/**
 * 12. Pentatonic Hardware Synth Key-Jump (Keys 1–8)
 * D-major pentatonic scale (D3, E3, F#3, A3, B3, D4, E4, F#4) with crisp plucked
 * bell/synth attack and stereo keyboard mapping (-0.36 L -> +0.36 R).
 */
function synthesizeKeyJump(rig: AudioRig, chapterIndex: number) {
  const { ctx } = rig;
  const clampedIdx = Number.isFinite(chapterIndex)
    ? Math.max(0, Math.min(KEY_JUMP_FREQS.length - 1, Math.trunc(chapterIndex)))
    : 0;
  const baseFreq = KEY_JUMP_FREQS[clampedIdx] ?? 220.0;
  const keyPan = ((clampedIdx / (KEY_JUMP_FREQS.length - 1)) * 2 - 1) * 0.36;
  const dest = connectVoiceOutput(rig, keyPan);
  const t = ctx.currentTime;

  // Dedicated snappy plucked lowpass envelope
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.value = 1.6;
  lp.frequency.setValueAtTime(Math.min(3900, baseFreq * 8), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(360, baseFreq * 2.2), t + 0.28);
  lp.connect(dest);

  // Fundamental warm triangle pluck
  const core = ctx.createOscillator();
  core.type = "triangle";
  core.frequency.setValueAtTime(jitterPitch(baseFreq), t);

  const coreGain = ctx.createGain();
  coreGain.gain.setValueAtTime(MIN_GAIN, t);
  coreGain.gain.linearRampToValueAtTime(jitterGain(0.21), t + 0.003);
  coreGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.36);

  core.connect(coreGain);
  coreGain.connect(lp);
  core.start(t);
  core.stop(t + 0.38);

  // Octave bell harmonic shimmer
  const bell = ctx.createOscillator();
  bell.type = "sine";
  bell.frequency.setValueAtTime(jitterPitch(baseFreq * 2), t);

  const bellGain = ctx.createGain();
  bellGain.gain.setValueAtTime(MIN_GAIN, t);
  bellGain.gain.linearRampToValueAtTime(jitterGain(0.095), t + 0.002);
  bellGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.21);

  bell.connect(bellGain);
  bellGain.connect(dest);
  bell.start(t);
  bell.stop(t + 0.23);

  // Crisp 3rd-harmonic transient sparkle
  const sparkle = ctx.createOscillator();
  sparkle.type = "sine";
  sparkle.frequency.setValueAtTime(jitterPitch(baseFreq * 3), t);

  const sparkleGain = ctx.createGain();
  sparkleGain.gain.setValueAtTime(MIN_GAIN, t);
  sparkleGain.gain.linearRampToValueAtTime(jitterGain(0.032), t + 0.0015);
  sparkleGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.095);

  sparkle.connect(sparkleGain);
  sparkleGain.connect(dest);
  sparkle.start(t);
  sparkle.stop(t + 0.11);

  // Delicate tactile key-hammer noise transient
  triggerNoiseBurst(rig, dest, {
    kind: "white",
    duration: 0.011,
    peak: 0.11,
    filterType: "bandpass",
    frequency: 2400,
    q: 2.4,
    attack: 0.0008,
  });
}

/* ============================================================================
   PUBLIC ENGINE API + GLOBAL DELEGATION
   ============================================================================ */

export const soundEngine = {
  getState(): SoundState {
    return getSnapshot();
  },
  get enabled() {
    return getSnapshot().enabled;
  },
  get sfxEnabled() {
    ensurePrefsLoaded();
    return engine.sfxEnabled;
  },
  get unlocked() {
    return engine.unlocked;
  },

  /** Lazily initializes and resumes the single AudioContext on first user gesture. */
  unlockFromGesture() {
    ensurePrefsLoaded();
    syncSceneSfxState();
    if (engine.unlocked) {
      if (engine.rig?.ctx.state === "suspended") void engine.rig.ctx.resume();
      return;
    }
    const rig = ensureRig();
    if (!rig) return;
    engine.unlocked = true;
    void rig.ctx.resume();
    rampMasterGain(rig.ctx, rig.masterGain, engine.sfxEnabled ? MASTER_GAIN : 0, 0.06);
    emit();
  },

  toggleSfx(): boolean {
    ensurePrefsLoaded();
    const next = !engine.sfxEnabled;
    engine.sfxEnabled = next;
    writeStoredFlag(STORAGE_SFX, next);
    syncSceneSfxState();

    const rig = ensureRig();
    if (rig) {
      engine.unlocked = true;
      void rig.ctx.resume();
      rampMasterGain(rig.ctx, rig.masterGain, next ? MASTER_GAIN : 0, 0.09);
      if (next) {
        window.setTimeout(() => {
          if (engine.sfxEnabled && engine.rig) {
            synthesizeMechanicalSwitch(engine.rig, 0);
            emitAudioPulse(0.5);
          }
        }, 35);
      }
    }
    emit();
    return next;
  },

  toggle(): boolean {
    return this.toggleSfx();
  },

  subscribe(fn: (state: SoundState) => void) {
    engine.listeners.add(fn);
    return () => {
      engine.listeners.delete(fn);
    };
  },

  /** Zero-allocation pulse stream so HUD controls can visually react to triggered audio. */
  subscribeAudioPulse(listener: (intensity: number) => void): () => void {
    return subscribeAudioPulse(listener);
  },

  /**
   * Subtle chapter-entrance tactile tick (pure filtered pink-noise impulse,
   * zero oscillators, zero buffer allocations, 220ms cooldown).
   * Never invoked on mouse hover — triggered only when major chapters enter view.
   */
  playHoverTick(pan = 0) {
    const rig = getReadyRig(false);
    if (!rig) return;
    if (typeof document !== "undefined" && document.hidden) return;
    const now = performance.now();
    if (now - engine.lastChapterTickAt < 220) return;
    engine.lastChapterTickAt = now;

    const out = connectVoiceOutput(rig, pan);
    triggerNoiseBurst(rig, out, {
      kind: "pink",
      duration: 0.022,
      peak: jitterGain(0.042),
      filterType: "bandpass",
      frequency: jitterPitch(2350),
      q: 2.6,
      attack: 0.002,
    });
    emitAudioPulse(0.18);
  },

  /** 1. Rotary / Tab Mechanical Switch. */
  playMechanicalSwitch(pan = 0) {
    this.unlockFromGesture();
    const rig = getReadyRig(true);
    if (!rig) return;
    const now = performance.now();
    if (now - engine.lastSwitchAt < 30) return;
    engine.lastSwitchAt = now;
    synthesizeMechanicalSwitch(rig, pan);
    emitAudioPulse(0.52);
  },

  /** 2. Weighted Rosewood Chess Snap. */
  playChessSnap(isCapture = false, pan = 0) {
    this.unlockFromGesture();
    const rig = getReadyRig(true);
    if (!rig) return;
    const now = performance.now();
    if (now - engine.lastChessAt < 25) return;
    engine.lastChessAt = now;
    synthesizeChessSnap(rig, isCapture, pan);
    emitAudioPulse(isCapture ? 0.78 : 0.62);
  },

  /** 3A. Modal / Prologue Sheet Unfold Chime. */
  playDrawerChime() {
    this.unlockFromGesture();
    const rig = getReadyRig(true);
    if (!rig) return;
    synthesizeDrawerChime(rig);
    emitAudioPulse(0.6);
  },

  /** 3B. Modal / Prologue Sheet Close Tick. */
  playDrawerClose() {
    const rig = getReadyRig(true);
    if (!rig) return;
    synthesizeDrawerClose(rig);
    emitAudioPulse(0.35);
  },

  /** 4. Action Confirmation / Copy Pulse. */
  playConfirmPulse(pan = 0) {
    this.unlockFromGesture();
    const rig = getReadyRig(true);
    if (!rig) return;
    const now = performance.now();
    if (now - engine.lastConfirmAt < CONFIRM_DEBOUNCE_MS) return;
    engine.lastConfirmAt = now;
    synthesizeConfirmPulse(rig, pan);
    emitAudioPulse(0.48);
  },

  /**
   * 5. Chapter Shift Sub-Bass Swell & Filtered Air Sweep.
   * Strictly gated on unlocked && sfxEnabled && !document.hidden (>= 260ms cooldown).
   */
  playChapterShift(chapterIndex?: number, pan?: number) {
    if (typeof document !== "undefined" && document.hidden) return;
    const rig = getReadyRig(false);
    if (!rig) return;
    const now = performance.now();
    if (now - engine.lastChapterShiftAt < CHAPTER_SHIFT_COOLDOWN_MS) return;
    engine.lastChapterShiftAt = now;
    synthesizeChapterShift(rig, chapterIndex, pan);
    emitAudioPulse(0.55);
  },

  /** 6. Ultra-Crisp 14ms Micro-Click Detent for filter pills, tabs, and HUD toggles. */
  playMicroClick(pan = 0) {
    if (typeof document !== "undefined" && document.hidden) return;
    this.unlockFromGesture();
    const rig = getReadyRig(true);
    if (!rig) return;
    const now = performance.now();
    if (now - engine.lastMicroClickAt < MICRO_CLICK_COOLDOWN_MS) return;
    engine.lastMicroClickAt = now;
    synthesizeMicroClick(rig, pan);
    emitAudioPulse(0.38);
  },

  /**
   * 7. Subtle Pentatonic Harmonic Hover Ping (D4/F#4/A4/B4/D5/E5, ~0.032 peak).
   * Strictly gated on unlocked && sfxEnabled && !document.hidden (>= 140ms cooldown).
   * NEVER allocates or creates an AudioContext before a user gesture.
   */
  playHarmonicHover(pan?: number) {
    if (typeof document !== "undefined" && document.hidden) return;
    if (!engine.unlocked || !engine.sfxEnabled || !engine.rig) return;
    const rig = getReadyRig(false);
    if (!rig) return;
    const now = performance.now();
    if (now - engine.lastHarmonicHoverAt < HARMONIC_HOVER_COOLDOWN_MS) return;
    engine.lastHarmonicHoverAt = now;
    synthesizeHarmonicHover(rig, pan);
    emitAudioPulse(0.22);
  },

  /**
   * 8. Viewport Click Shockwave Impact (68Hz -> 32Hz sub drop + glass-tail decay).
   * Strictly gated on unlocked && sfxEnabled && !document.hidden (>= 180ms cooldown).
   */
  playShockwave(pan = 0) {
    if (typeof document !== "undefined" && document.hidden) return;
    if (!engine.unlocked || !engine.sfxEnabled || !engine.rig) return;
    const rig = getReadyRig(false);
    if (!rig) return;
    const now = performance.now();
    if (now - engine.lastShockwaveAt < SHOCKWAVE_COOLDOWN_MS) return;
    engine.lastShockwaveAt = now;
    synthesizeShockwave(rig, pan);
    emitAudioPulse(0.85);
  },

  /**
   * 9. Double-Click Cathedral Resonance Chord (55Hz->28Hz sub bloom + E3/B3 fifth shimmer + airy tail).
   * Strictly gated on unlocked && sfxEnabled && !document.hidden (>= 320ms cooldown).
   */
  playDoubleShockwave(pan = 0) {
    if (typeof document !== "undefined" && document.hidden) return;
    if (!engine.unlocked || !engine.sfxEnabled || !engine.rig) return;
    const rig = getReadyRig(false);
    if (!rig) return;
    const now = performance.now();
    if (now - engine.lastDoubleShockwaveAt < DOUBLE_SHOCKWAVE_COOLDOWN_MS) return;
    engine.lastDoubleShockwaveAt = now;
    synthesizeDoubleShockwave(rig, pan);
    emitAudioPulse(1.0);
  },

  /**
   * 10. Cyber-Telemetry X-Ray Toggle (power-up rise + twin pings / power-down drop).
   * Strictly gated on unlocked && sfxEnabled && !document.hidden (>= 120ms cooldown).
   */
  playXrayToggle(enabled: boolean) {
    if (typeof document !== "undefined" && document.hidden) return;
    if (!engine.unlocked || !engine.sfxEnabled || !engine.rig) return;
    const rig = getReadyRig(false);
    if (!rig) return;
    const now = performance.now();
    if (now - engine.lastXrayToggleAt < XRAY_TOGGLE_COOLDOWN_MS) return;
    engine.lastXrayToggleAt = now;
    synthesizeXrayToggle(rig, enabled);
    emitAudioPulse(0.72);
  },

  /**
   * @deprecated Overdrive mode was removed in the canonical 6-field sceneState reset.
   * Retained as a harmless alias delegating to playMechanicalSwitch.
   */
  playOverdriveToggle(_enabled: boolean) {
    this.playMechanicalSwitch(0);
  },

  /**
   * 11. Hardware Synth Pentatonic Key-Jump (keys 1–8: D3 -> E3 -> F#3 -> A3 -> B3 -> D4 -> E4 -> F#4).
   * Strictly gated on unlocked && sfxEnabled && !document.hidden (>= 80ms cooldown).
   */
  playKeyJump(chapterIndex: number) {
    if (typeof document !== "undefined" && document.hidden) return;
    if (!engine.unlocked || !engine.sfxEnabled || !engine.rig) return;
    const rig = getReadyRig(false);
    if (!rig) return;
    const now = performance.now();
    if (now - engine.lastKeyJumpAt < KEY_JUMP_COOLDOWN_MS) return;
    engine.lastKeyJumpAt = now;
    synthesizeKeyJump(rig, chapterIndex);
    emitAudioPulse(0.75);
  },

  /**
   * Attaches a passive global pointerdown listener on `document` so interactive
   * clicks (`button`, `a`, `[role="tab"]`, `[data-cursor]`) receive tactile feedback
   * automatically. Hovering is intentionally silent.
   */
  attachGlobalDelegation(): () => void {
    if (typeof document === "undefined") return () => {};

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      const isAudioDock = Boolean(target?.closest("[data-audio-dock]"));
      if (!isAudioDock) {
        this.unlockFromGesture();
      }
      if (!target || isAudioDock) return;

      // Chessboard squares trigger playChessSnap directly in ChessBoard.tsx
      if (target.closest(".chess-board-frame button")) return;

      const interactive = target.closest<HTMLElement>(INTERACTIVE_SELECTOR);
      if (!interactive) return;

      // Elements with dedicated hooks (tabs, drawers, chess, waypoints) declare data-sound-own to avoid double triggers
      if (interactive.dataset["soundOwn"] === "true") return;

      const pan = panFromClientX(event.clientX);
      if (interactive.matches('[role="tab"]')) {
        this.playMechanicalSwitch(pan);
      } else {
        this.playConfirmPulse(pan);
      }
    };

    const onVisibilityChange = () => {
      const rig = engine.rig;
      if (!rig) return;
      if (document.hidden) {
        if (typeof rig.ctx.suspend === "function" && rig.ctx.state === "running") {
          void rig.ctx.suspend();
        }
      } else if (engine.sfxEnabled && engine.unlocked && rig.ctx.state === "suspended") {
        void rig.ctx.resume();
      }
    };

    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  },

  /* ---- Backwards-compatible aliases ---- */
  hover(_pan = 0) {
    // Silent: hover SFX disabled
  },
  click(pan = 0) {
    this.playConfirmPulse(pan);
  },
  tab(pan = 0) {
    this.playMechanicalSwitch(pan);
  },
  chapterShift(chapterIndex?: number, pan?: number) {
    this.playChapterShift(chapterIndex, pan);
  },
  microClick(pan = 0) {
    this.playMicroClick(pan);
  },
  harmonicHover(pan?: number) {
    this.playHarmonicHover(pan);
  },
  shockwave(pan = 0) {
    this.playShockwave(pan);
  },
  doubleShockwave(pan = 0) {
    this.playDoubleShockwave(pan);
  },
  xrayToggle(enabled: boolean) {
    this.playXrayToggle(enabled);
  },
  overdriveToggle(enabled: boolean) {
    this.playOverdriveToggle(enabled);
  },
  keyJump(chapterIndex: number) {
    this.playKeyJump(chapterIndex);
  },
  chessMove(isCapture = false, pan = 0) {
    this.playChessSnap(isCapture, pan);
  },
  reveal() {
    this.playDrawerChime();
  },
  magneticSnap(_pan = 0) {
    // Silent: hover SFX disabled
  },
  scrollDetent(_direction: 1 | -1 = 1, _pan = 0) {
    // Silent: scroll SFX disabled
  },
  letter(_index: number, _pan = 0) {
    // Silent: hover SFX disabled
  },
  whoosh(_speedPxPerSec: number, _pan = 0) {
    // Silent
  },
  typeTick() {
    // Silent
  },

  /** Test-only reset helper (disposes cached AudioRig between unit tests). */
  _resetForTests() {
    if (engine.rig) {
      try {
        void engine.rig.ctx.close?.();
      } catch {
        // ignore close errors in mocks
      }
    }
    engine.rig = null;
    engine.unlocked = false;
    engine.prefsLoaded = false;
    engine.sfxEnabled = true;
    engine.lastConfirmAt = 0;
    engine.lastSwitchAt = 0;
    engine.lastChessAt = 0;
    engine.lastChapterTickAt = 0;
    engine.lastChapterShiftAt = 0;
    engine.lastMicroClickAt = 0;
    engine.lastHarmonicHoverAt = 0;
    engine.lastShockwaveAt = 0;
    engine.lastDoubleShockwaveAt = 0;
    engine.lastXrayToggleAt = 0;
    engine.lastKeyJumpAt = 0;
    engine.harmonicStep = 0;
    syncSceneSfxState();
  },
};

export const sound = soundEngine;
export default soundEngine;

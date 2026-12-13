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

const STORAGE_SFX = "sts-audio-sfx";
const MIN_GAIN = 0.0001;
const MASTER_GAIN = 0.28;
const MASTER_LOWPASS_HZ = 4200;
const CONFIRM_DEBOUNCE_MS = 40;
const INTERACTIVE_SELECTOR = 'button, a, [role="tab"], [data-cursor]';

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
  lastConfirmAt: 0,
  lastSwitchAt: 0,
  lastChessAt: 0,
  lastChapterTickAt: 0,
};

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

  // 24ms damped relay sine thump (280Hz -> 110Hz)
  const thump = ctx.createOscillator();
  thump.type = "sine";
  thump.frequency.setValueAtTime(jitterPitch(280), t);
  thump.frequency.exponentialRampToValueAtTime(jitterPitch(110), t + 0.024);

  const thumpGain = ctx.createGain();
  thumpGain.gain.setValueAtTime(MIN_GAIN, t);
  thumpGain.gain.linearRampToValueAtTime(jitterGain(0.46), t + 0.002);
  thumpGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.024);

  thump.connect(thumpGain);
  thumpGain.connect(dest);
  thump.start(t);
  thump.stop(t + 0.032);

  // 18ms bandpass-filtered (1400Hz, Q: 3.5) mechanical switch snap
  triggerNoiseBurst(rig, dest, {
    kind: "pink",
    duration: 0.018,
    peak: 0.34,
    filterType: "bandpass",
    frequency: 1400,
    q: 3.5,
    attack: 0.0012,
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
    { freq: 1200, offset: 0, peak: 0.24, dur: 0.022 },
    { freq: 1800, offset: 0.035, peak: 0.2, dur: 0.026 },
  ];

  ticks.forEach(({ freq, offset, peak, dur }) => {
    const start = t + offset;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(jitterPitch(freq), start);

    const g = ctx.createGain();
    g.gain.setValueAtTime(MIN_GAIN, start);
    g.gain.linearRampToValueAtTime(jitterGain(peak), start + 0.002);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, start + dur);

    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  });

  // Subtle tactile transient on initial actuation
  triggerNoiseBurst(rig, dest, {
    kind: "white",
    duration: 0.005,
    peak: 0.1,
    filterType: "highpass",
    frequency: 2800,
    q: 0.8,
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

    const rig = ensureRig();
    if (rig) {
      engine.unlocked = true;
      void rig.ctx.resume();
      rampMasterGain(rig.ctx, rig.masterGain, next ? MASTER_GAIN : 0, 0.09);
      if (next) {
        window.setTimeout(() => {
          if (engine.sfxEnabled && engine.rig) {
            synthesizeMechanicalSwitch(engine.rig, 0);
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
  },

  /** 3A. Modal / Prologue Sheet Unfold Chime. */
  playDrawerChime() {
    this.unlockFromGesture();
    const rig = getReadyRig(true);
    if (!rig) return;
    synthesizeDrawerChime(rig);
  },

  /** 3B. Modal / Prologue Sheet Close Tick. */
  playDrawerClose() {
    const rig = getReadyRig(true);
    if (!rig) return;
    synthesizeDrawerClose(rig);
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
  },
};

export const sound = soundEngine;
export default soundEngine;

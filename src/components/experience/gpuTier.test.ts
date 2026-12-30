import { describe, expect, it } from "vitest";
import { stepAdaptiveDpr, type AdaptiveDprState } from "./gpuTier";

describe("adaptive sustained-interval DPR controller", () => {
  it("steps down DPR only after two consecutive sustained slow windows and respects cooldown", () => {
    const state: AdaptiveDprState = {
      currentDpr: 1.5,
      slowWindows: 0,
      fastWindows: 0,
      cooldownRemaining: 0,
    };

    // Single brief slow window should not drop DPR
    expect(stepAdaptiveDpr(state, 34, 1.5)).toBe(1.5);
    // Second consecutive sustained slow window drops 1.5 -> 1.25
    expect(stepAdaptiveDpr(state, 33, 1.5)).toBe(1.25);
    // Cooldown prevents thrashing immediately afterward
    expect(stepAdaptiveDpr(state, 40, 1.5, 1.5)).toBe(1.25);
    expect(stepAdaptiveDpr(state, 40, 1.5, 1.5)).toBe(1.25);
    // After cooldown clears, two more slow windows step down 1.25 -> 1.0 (floor)
    expect(stepAdaptiveDpr(state, 35, 1.5)).toBe(1.25);
    expect(stepAdaptiveDpr(state, 35, 1.5)).toBe(1);
    expect(stepAdaptiveDpr(state, 45, 1.5, 5)).toBe(1);
  });

  it("steps DPR back up only after three sustained fast windows and never exceeds ceiling", () => {
    const state: AdaptiveDprState = {
      currentDpr: 1,
      slowWindows: 0,
      fastWindows: 0,
      cooldownRemaining: 0,
    };

    expect(stepAdaptiveDpr(state, 10, 1.5)).toBe(1);
    expect(stepAdaptiveDpr(state, 10, 1.5)).toBe(1);
    expect(stepAdaptiveDpr(state, 10, 1.5)).toBe(1.25);
    // Advance past 4s cooldown
    expect(stepAdaptiveDpr(state, 10, 1.5, 4.0)).toBe(1.25);
    expect(stepAdaptiveDpr(state, 10, 1.5)).toBe(1.25);
    expect(stepAdaptiveDpr(state, 10, 1.5)).toBe(1.25);
    expect(stepAdaptiveDpr(state, 10, 1.5)).toBe(1.5);
    // Never exceeds 1.5 ceiling
    expect(stepAdaptiveDpr(state, 8, 2.0, 5.0)).toBe(1.5);
  });
});

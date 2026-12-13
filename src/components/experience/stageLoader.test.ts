import { describe, expect, it } from "vitest";
import {
  WORLD_STAGE_ORDER,
  canMountWorldStage,
  getActiveStageLabel,
  getNextWorldStage,
  markWorldStageReady,
} from "./stageLoader";

describe("3-stage progressive 3D bundle loader state machine", () => {
  it("loads the interactive topography map first, then the warp tunnel, then the atmosphere engine", () => {
    expect(WORLD_STAGE_ORDER).toEqual(["map", "warp", "atmosphere"]);
  });

  it("strictly gates each stage until the preceding stage signals its first drawn frame", () => {
    expect(canMountWorldStage("map", 0)).toBe(true);
    expect(canMountWorldStage("warp", 0)).toBe(false);
    expect(canMountWorldStage("atmosphere", 0)).toBe(false);
    expect(getNextWorldStage(0)).toBe("map");
    expect(getActiveStageLabel(0)).toBe("map");

    const afterMap = markWorldStageReady(0, "map");
    expect(afterMap).toBe(1);
    expect(canMountWorldStage("map", afterMap)).toBe(true);
    expect(canMountWorldStage("warp", afterMap)).toBe(true);
    expect(canMountWorldStage("atmosphere", afterMap)).toBe(false);
    expect(getNextWorldStage(afterMap)).toBe("warp");
    expect(getActiveStageLabel(afterMap)).toBe("warp");

    const afterWarp = markWorldStageReady(afterMap, "warp");
    expect(afterWarp).toBe(2);
    expect(canMountWorldStage("atmosphere", afterWarp)).toBe(true);
    expect(getNextWorldStage(afterWarp)).toBe("atmosphere");
    expect(getActiveStageLabel(afterWarp)).toBe("atmosphere");

    const allReady = markWorldStageReady(afterWarp, "atmosphere");
    expect(allReady).toBe(3);
    expect(getNextWorldStage(allReady)).toBeNull();
    expect(getActiveStageLabel(allReady)).toBe("atmosphere");
  });

  it("advances monotonically and ignores duplicate or out-of-order lower stage reports", () => {
    expect(markWorldStageReady(1, "map")).toBe(1);
    expect(markWorldStageReady(2, "map")).toBe(2);
    expect(markWorldStageReady(3, "warp")).toBe(3);
  });
});

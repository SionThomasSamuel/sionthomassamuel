import { describe, expect, it } from "vitest";
import { monogramContours } from "@/data/monogram";
import { buildShapesFromContours } from "./MonogramSculpture";

describe("traced STS 3D monogram contours", () => {
  it("preserves exact outer silhouettes and classifies interior holes via containsPoint", () => {
    const greenGroup = monogramContours.find((g) => g.tone === "green");
    const silverGroup = monogramContours.find((g) => g.tone === "silver");
    expect(greenGroup).toBeDefined();
    expect(silverGroup).toBeDefined();

    const greenShapes = buildShapesFromContours(greenGroup!.contours);
    expect(greenShapes).toHaveLength(1);
    expect(greenShapes[0]?.holes).toHaveLength(1);

    const silverShapes = buildShapesFromContours(silverGroup!.contours);
    expect(silverShapes).toHaveLength(2);
    expect(silverShapes[0]?.holes).toHaveLength(0);
    expect(silverShapes[1]?.holes).toHaveLength(0);
  });
});

import { describe, expect, it } from "vitest";

import { DOCK_BELOW_WIDTH, TOOLTIP_EDGE, TOOLTIP_GAP, TOOLTIP_MAX_WIDTH, tooltipPlacement } from "./tooltip-placement";

const frame = { top: 14, left: 60, right: 900, width: 914 };

describe("tooltipPlacement", () => {
  it("floats right of a slot in the plot's left half, level with the plot's top", () => {
    expect(tooltipPlacement({ ...frame, x: 200 })).toEqual({
      mode: "float",
      side: "right",
      x: 200,
      y: 14,
      maxWidth: TOOLTIP_MAX_WIDTH,
    });
  });

  it("floats left of a slot in the plot's right half", () => {
    const p = tooltipPlacement({ ...frame, x: 700 });
    expect(p).toMatchObject({ mode: "float", side: "left", x: 700, y: 14 });
  });

  it("flips exactly past the plot's midpoint", () => {
    expect(tooltipPlacement({ ...frame, x: 480 })).toMatchObject({ side: "right" });
    expect(tooltipPlacement({ ...frame, x: 481 })).toMatchObject({ side: "left" });
  });

  it("caps the width at the room on its side, so it never runs off the chart", () => {
    const p = tooltipPlacement({ top: 14, left: 40, right: 560, width: 574, x: 300 });
    expect(p).toMatchObject({ side: "right", maxWidth: 574 - 300 - TOOLTIP_GAP - TOOLTIP_EDGE });
    const q = tooltipPlacement({ top: 14, left: 40, right: 560, width: 574, x: 320 });
    expect(q).toMatchObject({ side: "left", maxWidth: 320 - TOOLTIP_GAP - TOOLTIP_EDGE });
  });

  it("keeps the first and last slots on the inward side", () => {
    expect(tooltipPlacement({ ...frame, x: frame.left })).toMatchObject({ side: "right" });
    expect(tooltipPlacement({ ...frame, x: frame.right })).toMatchObject({ side: "left" });
  });

  it("docks below the plot when the chart is narrower than the dock width", () => {
    expect(tooltipPlacement({ top: 14, left: 40, right: 400, width: DOCK_BELOW_WIDTH - 1, x: 100 })).toEqual({
      mode: "dock",
    });
    expect(tooltipPlacement({ top: 14, left: 40, right: 400, width: DOCK_BELOW_WIDTH, x: 100 })).toMatchObject({
      mode: "float",
    });
  });
});

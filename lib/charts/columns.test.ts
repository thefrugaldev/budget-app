import { describe, expect, it } from "vitest";

import {
  columnEndLabelY,
  columnLabelsFit,
  direction,
  directionLabel,
  groupedBand,
  referenceSpan,
  signedExtent,
  spanRect,
  stackSigned,
} from "./columns";
import { extentScale } from "./scale";

describe("groupedBand", () => {
  it("centers each group in its slot", () => {
    const band = groupedBand(4, 2, 400, 50);
    expect(band.slot).toBe(100);
    expect([0, 1, 2, 3].map(band.center)).toEqual([100, 200, 300, 400]);
  });

  it("fits the bars and their gaps inside the group, centered", () => {
    const band = groupedBand(2, 3, 200, 0, { outerGap: 0.2, innerGap: 0.5 });
    // Group width 80 = 3 bars + 2 half-bar gaps = 4 bar widths.
    expect(band.barWidth).toBeCloseTo(20);
    expect([0, 1, 2].map((s) => band.x(0, s))).toEqual([10, 40, 70]);
    // The last bar ends where the group does: 50 + 40.
    expect(band.x(0, 2) + band.barWidth).toBeCloseTo(90);
  });

  it("gives a single series the whole group width", () => {
    const band = groupedBand(1, 1, 100, 0, { outerGap: 0.5 });
    expect(band.barWidth).toBe(50);
    expect(band.x(0, 0)).toBe(25);
  });

  it("survives zero groups or series without dividing by zero", () => {
    const band = groupedBand(0, 0, 100);
    expect(Number.isFinite(band.slot)).toBe(true);
    expect(Number.isFinite(band.barWidth)).toBe(true);
  });
});

describe("spanRect", () => {
  // [-100, 100] over 200px: y(100) = 0, y(0) = 100, y(-100) = 200.
  const { y } = extentScale(-100, 100, 200);

  it("draws a positive column up from zero", () => {
    expect(spanRect(y, 0, 50)).toEqual({ y: 50, height: 50 });
  });

  it("draws a negative column down from zero", () => {
    expect(spanRect(y, 0, -50)).toEqual({ y: 100, height: 50 });
  });

  it("draws a stacked segment between two values in either order", () => {
    expect(spanRect(y, 20, 60)).toEqual({ y: 40, height: 40 });
    expect(spanRect(y, 60, 20)).toEqual({ y: 40, height: 40 });
  });
});

describe("stackSigned", () => {
  it("stacks positives upward and negatives downward, each from zero", () => {
    expect(stackSigned([3, -1, 2, -4])).toEqual([
      { from: 0, to: 3 },
      { from: 0, to: -1 },
      { from: 3, to: 5 },
      { from: -1, to: -5 },
    ]);
  });

  it("leaves a null out of the stack", () => {
    expect(stackSigned([null, 2, null, 1])).toEqual([null, { from: 0, to: 2 }, null, { from: 2, to: 3 }]);
  });

  it("gives a zero value an empty span at the top of the positive stack", () => {
    expect(stackSigned([5, 0])).toEqual([
      { from: 0, to: 5 },
      { from: 5, to: 5 },
    ]);
  });
});

describe("signedExtent", () => {
  it("spans the values and always includes zero", () => {
    expect(signedExtent([3, 7])).toEqual([0, 7]);
    expect(signedExtent([-3, -7])).toEqual([-7, 0]);
    expect(signedExtent([-2, 5])).toEqual([-2, 5]);
  });

  it("is [0, 0] for no values", () => {
    expect(signedExtent([])).toEqual([0, 0]);
  });
});

describe("direction", () => {
  it("names the direction of a change in words", () => {
    expect([12, -3, 0].map((v) => directionLabel(direction(v)))).toEqual(["Up", "Down", "No change"]);
  });

  it("treats a sub-cent change as flat", () => {
    expect(direction(0.004)).toBe("flat");
    expect(direction(-0.004)).toBe("flat");
    expect(direction(0.006)).toBe("up");
  });
});

describe("referenceSpan", () => {
  it("overhangs the column by a few pixels on each side", () => {
    expect(referenceSpan(100, 40)).toEqual({ x1: 94, x2: 146 });
    expect(referenceSpan(100, 40, 10)).toEqual({ x1: 90, x2: 150 });
  });

  it("never draws narrower than the column", () => {
    expect(referenceSpan(10, 20, -1)).toEqual({ x1: 10, x2: 30 });
  });
});

describe("columnLabelsFit", () => {
  it("fits when every slot is wider than the widest label and a gap", () => {
    // "+$152K" at 12px ≈ 6 × 6.96 = 41.8px.
    expect(columnLabelsFit(56, ["+$152K", "−$8K"])).toBe(true);
    expect(columnLabelsFit(50, ["+$152K", "−$8K"])).toBe(false);
  });

  it("fits an empty set", () => {
    expect(columnLabelsFit(12, [])).toBe(true);
  });
});

describe("columnEndLabelY", () => {
  const column = { topY: 100, bottomY: 200 };

  it("sits above a gain's column and below a loss's", () => {
    expect(columnEndLabelY(column, "above", 14, 250)).toBe(90);
    expect(columnEndLabelY(column, "below", 14, 250)).toBeCloseTo(200 + 10 + 9.6);
  });

  it("goes outside the other end rather than leave the plot", () => {
    expect(columnEndLabelY({ topY: 20, bottomY: 200 }, "above", 14, 250)).toBeCloseTo(219.6);
    expect(columnEndLabelY({ topY: 100, bottomY: 245 }, "below", 14, 250)).toBe(90);
  });

  it("keeps the preferred side when neither fits", () => {
    expect(columnEndLabelY({ topY: 20, bottomY: 245 }, "above", 14, 250)).toBe(10);
  });
});

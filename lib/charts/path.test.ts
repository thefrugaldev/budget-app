import { describe, expect, it } from "vitest";

import { areaPath, bandPath, gappedLinePath, linePath, seriesDash, splitLastSegment } from "./path";

describe("linePath", () => {
  it("moves to the first point then lines to the rest", () => {
    expect(linePath([{ x: 0, y: 10 }, { x: 5, y: 20 }, { x: 10, y: 0 }])).toBe(
      "M 0 10 L 5 20 L 10 0",
    );
  });

  it("rounds coordinates to two decimals", () => {
    expect(linePath([{ x: 1.23456, y: 9.87654 }])).toBe("M 1.23 9.88");
  });

  it("is empty for no points", () => {
    expect(linePath([])).toBe("");
  });
});

describe("areaPath", () => {
  it("draws the line then closes down to the baseline and back", () => {
    expect(areaPath([{ x: 0, y: 10 }, { x: 10, y: 4 }], 30)).toBe(
      "M 0 10 L 10 4 L 10 30 L 0 30 Z",
    );
  });

  it("closes to an arbitrary baseline (e.g. the zero line, not the bottom)", () => {
    // A single-point area still closes into a (degenerate) filled shape.
    expect(areaPath([{ x: 5, y: 8 }], 20)).toBe("M 5 8 L 5 20 L 5 20 Z");
  });

  it("is empty for no points", () => {
    expect(areaPath([], 30)).toBe("");
  });
});

describe("gappedLinePath", () => {
  it("draws one subpath when nothing is missing", () => {
    expect(gappedLinePath([{ x: 0, y: 1 }, { x: 5, y: 2 }])).toBe("M 0 1 L 5 2");
  });

  it("breaks the line at a gap and resumes after it", () => {
    expect(
      gappedLinePath([{ x: 0, y: 1 }, { x: 5, y: 2 }, null, { x: 15, y: 3 }, { x: 20, y: 4 }]),
    ).toBe("M 0 1 L 5 2 M 15 3 L 20 4");
  });

  it("stops where trailing values are missing (a month not reached yet)", () => {
    expect(gappedLinePath([{ x: 0, y: 1 }, { x: 5, y: 2 }, null, null])).toBe("M 0 1 L 5 2");
  });

  it("skips leading gaps", () => {
    expect(gappedLinePath([null, { x: 5, y: 2 }, { x: 10, y: 3 }])).toBe("M 5 2 L 10 3");
  });

  it("is empty when nothing is defined", () => {
    expect(gappedLinePath([null, null])).toBe("");
    expect(gappedLinePath([])).toBe("");
  });
});

describe("seriesDash", () => {
  it("starts solid, then gives each further series a distinct pattern", () => {
    const first4 = [0, 1, 2, 3].map(seriesDash);
    expect(first4[0]).toBeUndefined();
    expect(new Set(first4).size).toBe(4);
  });

  it("cycles past the last pattern", () => {
    expect(seriesDash(4)).toBe(seriesDash(0));
    expect(seriesDash(5)).toBe(seriesDash(1));
  });
});

describe("splitLastSegment", () => {
  const a = { x: 0, y: 0 };
  const b = { x: 1, y: 1 };
  const c = { x: 2, y: 2 };

  it("splits off the segment into the last defined point", () => {
    expect(splitLastSegment([a, b, c, null])).toEqual({ settled: [a, b], last: [b, c] });
  });

  it("has no segment when the point before the last is missing or absent", () => {
    expect(splitLastSegment([a, null, c])).toEqual({ settled: [a, null], last: null });
    expect(splitLastSegment([c])).toEqual({ settled: [], last: null });
    expect(splitLastSegment([null, null])).toEqual({ settled: [null, null], last: null });
  });
});

describe("bandPath", () => {
  it("runs along the upper line, back along the lower, and closes", () => {
    expect(
      bandPath(
        [{ x: 0, y: 1 }, { x: 10, y: 2 }],
        [{ x: 0, y: 8 }, { x: 10, y: 9 }],
      ),
    ).toBe("M 0 1 L 10 2 L 10 9 L 0 8 Z");
  });

  it("is empty without two points on each side", () => {
    expect(bandPath([{ x: 0, y: 1 }], [{ x: 0, y: 2 }])).toBe("");
  });
});

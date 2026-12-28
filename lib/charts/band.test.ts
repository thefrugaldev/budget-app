import { describe, expect, it } from "vitest";

import { bandRuns } from "./band";

describe("bandRuns", () => {
  it("is one run when upper stays on top", () => {
    expect(bandRuns([5, 6, 7], [1, 2, 3])).toEqual([
      {
        flipped: false,
        points: [
          { t: 0, upper: 5, lower: 1 },
          { t: 1, upper: 6, lower: 2 },
          { t: 2, upper: 7, lower: 3 },
        ],
      },
    ]);
  });

  it("flips where lower is on top", () => {
    expect(bandRuns([1, 2], [5, 6]).map((r) => r.flipped)).toEqual([true]);
  });

  it("splits at the crossing, which both runs share", () => {
    // Gap +4 at slot 0, −4 at slot 1: they meet halfway, at value 4.
    const runs = bandRuns([6, 6], [2, 10]);
    expect(runs.map((r) => r.flipped)).toEqual([false, true]);
    expect(runs[0].points.at(-1)).toEqual({ t: 0.5, upper: 6, lower: 6 });
    expect(runs[1].points[0]).toEqual({ t: 0.5, upper: 6, lower: 6 });
  });

  it("places an uneven crossing where the segments meet", () => {
    // Gap +3 then −1: crosses three quarters of the way, upper 0 → 4 there is 3.
    const [first] = bandRuns([0, 4], [-3, 5]);
    expect(first.points.at(-1)).toEqual({ t: 0.75, upper: 3, lower: 3 });
  });

  it("lets a touching point join the run it's in, without splitting", () => {
    expect(bandRuns([5, 3, 5], [1, 3, 1]).map((r) => r.points.length)).toEqual([3]);
    expect(bandRuns([3, 5], [3, 1])).toEqual([
      { flipped: false, points: [{ t: 0, upper: 3, lower: 3 }, { t: 1, upper: 5, lower: 1 }] },
    ]);
  });

  it("breaks where either series has no value and drops runs with no area", () => {
    const runs = bandRuns([5, 5, null, 5, 5, 5], [1, 1, 1, 1, null, 1]);
    expect(runs.map((r) => r.points.map((p) => p.t))).toEqual([[0, 1]]);
  });

  it("is empty with nothing to shade", () => {
    expect(bandRuns([], [])).toEqual([]);
    expect(bandRuns([1], [0])).toEqual([]);
  });
});

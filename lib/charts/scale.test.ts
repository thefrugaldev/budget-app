import { describe, expect, it } from "vitest";

import { fmtCompact } from "@/lib/budget";

import {
  axisDigits,
  bandScale,
  clampLabelX,
  domainMax,
  extentScale,
  labelStride,
  linearScale,
  niceScale,
  spreadX,
} from "./scale";

describe("domainMax", () => {
  it("returns the largest value with no headroom", () => {
    expect(domainMax([3, 7, 2])).toBe(7);
  });

  it("floors at 1 for an empty dataset", () => {
    expect(domainMax([])).toBe(1);
  });

  it("floors at 1 when every value is below the floor", () => {
    expect(domainMax([0, 0])).toBe(1);
    expect(domainMax([0.3])).toBe(1);
  });

  it("lifts the ceiling by the headroom fraction", () => {
    expect(domainMax([100], { headroom: 0.15 })).toBeCloseTo(115, 10);
  });

  it("honors a custom floor", () => {
    expect(domainMax([], { floor: 10 })).toBe(10);
    expect(domainMax([4], { floor: 10 })).toBe(10);
  });
});

describe("linearScale", () => {
  it("maps a value proportionally into the extent", () => {
    expect(linearScale(100, 200).length(50)).toBe(100);
  });

  it("maps the domain max to the full extent", () => {
    expect(linearScale(100, 200).length(100)).toBe(200);
  });

  it("clamps negative values to zero (bars never invert)", () => {
    expect(linearScale(100, 200).length(-5)).toBe(0);
  });

  it("stays finite when the domain floors at zero (no NaN/Infinity)", () => {
    // The degenerate case the render-time domain floor guards against: a
    // near-zero dataset with no plan. safeMax → 1, so lengths stay finite.
    const scale = linearScale(0, 200);
    expect(scale.length(0)).toBe(0);
    expect(Number.isFinite(scale.length(0.3))).toBe(true);
  });
});

describe("bandScale", () => {
  it("divides the extent into equal slots", () => {
    expect(bandScale(4, 400).slot).toBe(100);
  });

  it("centers content within each slot", () => {
    const band = bandScale(4, 400);
    expect(band.center(0)).toBe(50);
    expect(band.center(3)).toBe(350);
  });

  it("offsets centers by the start position", () => {
    // slot = 100/2 = 50; center(0) = start 20 + slot/2 25 = 45.
    expect(bandScale(2, 100, 20).center(0)).toBe(45);
    expect(bandScale(2, 100, 20).center(1)).toBe(95);
  });

  it("guards against a zero count (no divide-by-zero)", () => {
    const band = bandScale(0, 400);
    expect(band.slot).toBe(400);
    expect(Number.isFinite(band.center(0))).toBe(true);
  });
});

describe("spreadX", () => {
  it("places points edge-to-edge across the extent", () => {
    const x = spreadX(5, 400);
    expect(x.at(0)).toBe(0);
    expect(x.at(4)).toBe(400);
    expect(x.at(2)).toBe(200);
  });

  it("offsets by the start position", () => {
    const x = spreadX(3, 100, 20);
    expect(x.at(0)).toBe(20);
    expect(x.at(2)).toBe(120);
  });

  it("puts a single point at the start (no span to divide)", () => {
    expect(spreadX(1, 400, 10).at(0)).toBe(10);
  });
});

describe("extentScale", () => {
  it("maps max to the top and min to the bottom", () => {
    const s = extentScale(0, 100, 200);
    expect(s.y(100)).toBe(0);
    expect(s.y(0)).toBe(200);
    expect(s.y(50)).toBe(100);
  });

  it("supports a signed domain, exposing the zero line via y(0)", () => {
    // Domain [-100, 100] over 200px: 0 sits in the middle, negatives below it.
    const s = extentScale(-100, 100, 200);
    expect(s.y(0)).toBe(100);
    expect(s.y(-100)).toBe(200);
    expect(s.y(100)).toBe(0);
  });

  it("centers everything when the domain is degenerate (min === max)", () => {
    const s = extentScale(50, 50, 200);
    expect(s.y(50)).toBe(100);
    expect(Number.isFinite(s.y(0))).toBe(true);
  });
});

describe("niceScale", () => {
  it("rounds the domain out to nice bounds that contain the data", () => {
    const s = niceScale(97000, 210327, 4);
    expect(s.niceMin).toBeLessThanOrEqual(97000);
    expect(s.niceMax).toBeGreaterThanOrEqual(210327);
    // Bounds and step land on round numbers, not raw data values.
    expect(s.niceMin % s.step).toBe(0);
    expect(s.niceMax % s.step).toBe(0);
  });

  it("returns ascending ticks spanning the nice bounds", () => {
    const { ticks, niceMin, niceMax } = niceScale(0, 100, 5);
    expect(ticks[0]).toBe(niceMin);
    expect(ticks[ticks.length - 1]).toBe(niceMax);
    for (let i = 1; i < ticks.length; i++) expect(ticks[i]).toBeGreaterThan(ticks[i - 1]);
  });

  it("uses a fit-to-data domain that need not start at zero", () => {
    // A tight band of large values: the min floors to a round number well above
    // zero, so the plot fills with the data's range instead of hugging zero.
    const { niceMin } = niceScale(180000, 210000, 4);
    expect(niceMin).toBeGreaterThan(0);
  });

  it("widens a flat domain instead of dividing by zero", () => {
    const { ticks, niceMin, niceMax, step } = niceScale(500, 500, 4);
    expect(step).toBeGreaterThan(0);
    expect(niceMax).toBeGreaterThan(niceMin);
    expect(ticks.length).toBeGreaterThan(1);
    expect(ticks.every((t) => Number.isFinite(t))).toBe(true);
  });

  it("ends the axis near the data instead of nearly doubling it", () => {
    // The Saved vs. spent case from the #236 audit: data to ~$210K drew a 0–400K axis.
    const s = niceScale(0, 210327, 4);
    expect(s.niceMax).toBe(250000);
    expect(s.ticks).toEqual([0, 50000, 100000, 150000, 200000, 250000]);
  });

  it("fits a signed domain tightly and keeps a zero gridline", () => {
    // Rolling 12 growth: about −$50K to $520K drew −500K to 1M.
    const s = niceScale(-50000, 520000, 4);
    expect(s.niceMin).toBeGreaterThanOrEqual(-200000);
    expect(s.niceMax).toBeLessThanOrEqual(600000);
    expect(s.ticks).toContain(0);
  });

  it("never pads more than one step beyond the data at either end", () => {
    for (const [lo, hi] of [
      [0, 30000],
      [0, 152000],
      [-180000, 145000],
      [108000, 1580000],
      [0, 0.96],
      [3, 7],
    ]) {
      const s = niceScale(lo, hi, 4);
      expect(s.niceMin).toBeLessThanOrEqual(lo);
      expect(s.niceMax).toBeGreaterThanOrEqual(hi);
      expect(lo - s.niceMin).toBeLessThan(s.step);
      expect(s.niceMax - hi).toBeLessThan(s.step);
    }
  });

  it("keeps the gridline count near the target", () => {
    for (const [lo, hi] of [
      [0, 210327],
      [97000, 210327],
      [-180000, 145000],
      [0, 0.96],
      [0, 4_200_000],
    ]) {
      const intervals = niceScale(lo, hi, 4).ticks.length - 1;
      expect(intervals).toBeGreaterThanOrEqual(2);
      expect(intervals).toBeLessThanOrEqual(5);
    }
  });

  it("prints 2.5-multiple steps exactly, without float drift", () => {
    const { ticks, step } = niceScale(0, 0.96, 4);
    expect(step).toBe(0.25);
    expect(ticks).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it("handles a zero-only domain without NaN", () => {
    const { ticks, step } = niceScale(0, 0, 4);
    expect(step).toBeGreaterThan(0);
    expect(ticks.every((t) => Number.isFinite(t))).toBe(true);
  });
});

describe("labelStride", () => {
  it("labels everything when it fits", () => {
    const show = labelStride(5, 7);
    expect([0, 1, 2, 3, 4].map(show)).toEqual([true, true, true, true, true]);
  });

  it("thins a long axis but keeps both ends", () => {
    const show = labelStride(25, 7);
    // step = ceil(25 / 7) = 4
    expect(Array.from({ length: 25 }, (_, i) => i).filter(show)).toEqual([0, 4, 8, 12, 16, 20, 24]);
  });

  it("drops a stride label that would crowd the last one", () => {
    const show = labelStride(12, 8);
    // step = 2; index 10 sits right beside the last (11), so it's dropped.
    expect(Array.from({ length: 12 }, (_, i) => i).filter(show)).toEqual([0, 2, 4, 6, 8, 11]);
  });

  it("keeps a full step clear before the last label on a long axis", () => {
    const show = labelStride(86, 7);
    // step = 13; 78 is only 7 from the last (85), so it's dropped; 65 stays.
    const shown = Array.from({ length: 86 }, (_, i) => i).filter(show);
    expect(shown.slice(-2)).toEqual([65, 85]);
    expect(labelStride(24, 7)(20)).toBe(false); // 3 from the last, under a step of 4
  });

  it("handles an empty axis", () => {
    expect(labelStride(0, 7)(0)).toBe(true);
  });
});

describe("clampLabelX", () => {
  it("leaves a label that fits where it is", () => {
    expect(clampLabelX(300, "Jun 2026", 680)).toBe(300);
  });

  it("pulls a label in from the right edge", () => {
    // "Jun 2026": 8 chars × 10px × 0.58 = 46.4 wide, so its center can sit at most 23.2 from the edge.
    expect(clampLabelX(670, "Jun 2026", 680)).toBeCloseTo(656.8);
  });

  it("pulls a label in from the left edge", () => {
    expect(clampLabelX(5, "Jun 2026", 680)).toBeCloseTo(23.2);
  });
});

describe("axisDigits", () => {
  const labels = (ticks: number[]) => ticks.map((t) => fmtCompact(t, axisDigits(ticks, fmtCompact)));

  it("adds a digit when one would print two ticks the same", () => {
    // The Net worth trajectory regression (#236): a 50K step on a $1.4M axis
    // printed "$1.4M, $1.4M, $1.5M, $1.5M…" at one digit.
    expect(labels([1_400_000, 1_450_000, 1_500_000, 1_550_000, 1_600_000, 1_650_000])).toEqual([
      "$1.4M", "$1.45M", "$1.5M", "$1.55M", "$1.6M", "$1.65M",
    ]);
  });

  it("uses no digits when every tick is round", () => {
    expect(labels([0, 500_000, 1_000_000, 1_500_000, 2_000_000])).toEqual([
      "$0", "$500K", "$1M", "$1.5M", "$2M",
    ]);
    expect(axisDigits([0, 50_000, 100_000], fmtCompact)).toBe(0);
  });

  it("is 0 for a formatter that ignores digits", () => {
    expect(axisDigits([1, 2, 3], (v) => String(v))).toBe(0);
  });

  it("stops at the cap when nothing fits", () => {
    expect(axisDigits([1, 1], () => "same")).toBe(3);
  });
});

import { describe, expect, it } from "vitest";

import { fitTicks, yearTicks } from "./year-ticks";

/** "YYYY-MM" for every month from `from` through `to`, inclusive. */
function months(from: string, to: string): string[] {
  const out: string[] = [];
  let [y, m] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    if (m === 12) {
      y += 1;
      m = 1;
    } else {
      m += 1;
    }
  }
  return out;
}

describe("yearTicks", () => {
  it("labels each January with just its year", () => {
    const ticks = yearTicks(months("2019-05", "2026-12"));
    expect(ticks.map((t) => t.label)).toEqual(["2020", "2021", "2022", "2023", "2024", "2025", "2026"]);
    expect(ticks[0].index).toBe(8);
    expect(ticks[1].index - ticks[0].index).toBe(12);
  });

  it("returns none when the axis has fewer than two Januaries", () => {
    expect(yearTicks(months("2025-06", "2026-12"))).toEqual([]);
    expect(yearTicks(months("2026-02", "2026-12"))).toEqual([]);
  });

  it("returns none for an empty axis", () => {
    expect(yearTicks([])).toEqual([]);
  });
});

describe("fitTicks", () => {
  const yms = months("2019-05", "2026-12");
  const ticks = yearTicks(yms);
  /** Slots spread evenly across `width`, edge to edge. */
  const spread = (width: number) => (i: number) => (i / (yms.length - 1)) * width;

  it("keeps every year when there's room", () => {
    const placed = fitTicks(ticks, spread(900), 900);
    expect(placed.map((t) => t.label)).toEqual(["2020", "2021", "2022", "2023", "2024", "2025", "2026"]);
  });

  it("thins to every other year on a narrow axis, keeping the latest", () => {
    // A year is ~26px at 200px wide; a label plus its gap needs ~44px.
    const placed = fitTicks(ticks, spread(200), 200);
    expect(placed.map((t) => t.label)).toEqual(["2020", "2022", "2024", "2026"]);
    expect(placed.at(-1)?.label).toBe("2026");
  });

  it("thins to 5- then 10-year steps on a very long axis", () => {
    const long = yearTicks(months("1990-01", "2026-12"));
    const placed = fitTicks(long, (i) => i * 1.2, 1.2 * 443);
    const years = placed.map((t) => Number(t.label));
    const steps = new Set(years.slice(1).map((y, i) => y - years[i]));
    expect(steps.size).toBe(1);
    expect([5, 10]).toContain([...steps][0]);
    expect(years.at(-1)).toBe(2026);
  });

  it("never lets two drawn labels overlap", () => {
    for (const width of [120, 200, 320, 412, 600, 928]) {
      const placed = fitTicks(ticks, spread(width), width);
      for (let k = 1; k < placed.length; k++) {
        expect(placed[k].x - placed[k - 1].x).toBeGreaterThanOrEqual(4 * 12 * 0.58 + 16);
      }
    }
  });

  it("pulls an edge label inside the view and drops the neighbour it would hit", () => {
    // Januaries at the very first and last slot, with one squeezed beside the end.
    const edge = [
      { index: 0, label: "2020" },
      { index: 50, label: "2021" },
      { index: 96, label: "2022" },
      { index: 100, label: "2023" },
    ];
    const placed = fitTicks(edge, (i) => i * 4, 400);
    const half = (4 * 12 * 0.58) / 2;
    expect(placed[0].x).toBeCloseTo(half);
    expect(placed.at(-1)?.x).toBeCloseTo(400 - half);
    expect(placed.at(-1)?.label).toBe("2023");
    expect(placed.map((t) => t.label)).not.toContain("2022");
  });

  it("draws nothing for no ticks", () => {
    expect(fitTicks([], () => 0, 400)).toEqual([]);
  });
});

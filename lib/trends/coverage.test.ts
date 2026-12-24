import { describe, expect, it } from "vitest";

import type { MonthlyTrendPoint } from "@/types/budget";
import type { NetWorthPoint } from "@/types/net-worth";
import type { ChartRequirement } from "@/types/trends";

import { chartAvailability, trendsCoverage } from "./coverage";

const nw = (...yms: string[]): NetWorthPoint[] => yms.map((ym, i) => ({ ym, net: 1000 + i }));
const flow = (ym: string, spent: number, saved = 0): MonthlyTrendPoint => ({ ym, spent, saved });

describe("trendsCoverage", () => {
  it("is all null with no history", () => {
    expect(trendsCoverage([], [])).toEqual({ netWorth: null, flows: null, both: null, latestYm: null });
  });

  it("spans the net-worth series, counting months and calendar years", () => {
    const c = trendsCoverage(nw("2019-11", "2019-12", "2020-01"), []);
    expect(c.netWorth).toEqual({ firstYm: "2019-11", lastYm: "2020-01", months: 3, years: 2 });
    expect(c.flows).toBeNull();
    expect(c.both).toBeNull();
    expect(c.latestYm).toBe("2020-01");
  });

  it("ends spending/saving at the last month with activity, not trailing empty months", () => {
    const c = trendsCoverage([], [flow("2026-01", 100), flow("2026-02", 0, 50), flow("2026-03", 0)]);
    expect(c.flows).toEqual({ firstYm: "2026-01", lastYm: "2026-02", months: 2, years: 1 });
    expect(c.latestYm).toBe("2026-02");
  });

  it("treats all-zero flows as no history", () => {
    expect(trendsCoverage([], [flow("2026-01", 0)]).flows).toBeNull();
  });

  it("counts a refund-only month (negative spend) as activity", () => {
    expect(trendsCoverage([], [flow("2026-01", -20)]).flows?.lastYm).toBe("2026-01");
  });

  it("overlaps the two sources for `both`, and takes the newest month overall", () => {
    const c = trendsCoverage(nw("2019-05", "2019-06", "2020-01", "2020-02"), [
      flow("2020-01", 10),
      flow("2020-02", 10),
      flow("2020-03", 10),
    ]);
    expect(c.both).toEqual({ firstYm: "2020-01", lastYm: "2020-02", months: 2, years: 1 });
    expect(c.latestYm).toBe("2020-03");
  });

  it("has no overlap when the sources don't meet", () => {
    const c = trendsCoverage(nw("2019-01", "2019-02"), [flow("2020-01", 10)]);
    expect(c.both).toBeNull();
  });
});

describe("chartAvailability", () => {
  const months2: ChartRequirement = { source: "netWorth", unit: "months", ready: 2 };
  const years2: ChartRequirement = { source: "flows", unit: "years", ready: 2 };

  it("is empty, with a note, when the source has no history", () => {
    const a = chartAvailability(trendsCoverage([], []), months2);
    expect(a.state).toBe("empty");
    expect(a.note).toBe("No net-worth history yet.");
  });

  it("is limited with a single month, saying what there is and what it needs", () => {
    const a = chartAvailability(trendsCoverage(nw("2026-08"), []), months2);
    expect(a).toEqual({
      state: "limited",
      note: "Only 1 month of net-worth history so far. This chart fills in from 2 months.",
    });
  });

  it("is limited for a year-over-year chart with a single year", () => {
    const a = chartAvailability(trendsCoverage([], [flow("2026-01", 5), flow("2026-06", 5)]), years2);
    expect(a.state).toBe("limited");
    expect(a.note).toContain("Only 1 year of spending and saving history");
    expect(a.note).toContain("from 2 years");
  });

  it("is ready once the requirement is met", () => {
    expect(chartAvailability(trendsCoverage(nw("2026-07", "2026-08"), []), months2)).toEqual({
      state: "ready",
      note: null,
    });
    expect(
      chartAvailability(trendsCoverage([], [flow("2025-12", 5), flow("2026-01", 5)]), years2).state,
    ).toBe("ready");
  });
});

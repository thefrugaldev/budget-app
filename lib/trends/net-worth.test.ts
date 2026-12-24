import { describe, expect, it } from "vitest";

import { monthlyNetWorthSeries } from "@/lib/net-worth/series";
import type { Account, NetWorthPoint, Snapshot } from "@/types/net-worth";

import { monthlyNetWorthChange, sameMonthComparison } from ".";

/** Dense monthly series from `startYm`, one value per month. */
function series(startYm: string, nets: number[]): NetWorthPoint[] {
  const [y, m] = startYm.split("-").map(Number);
  return nets.map((net, i) => {
    const d = new Date(Date.UTC(y, m - 1 + i, 1));
    return { ym: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`, net };
  });
}

describe("monthlyNetWorthChange", () => {
  it("returns no rows for an empty or single-month series", () => {
    expect(monthlyNetWorthChange([])).toEqual([]);
    expect(monthlyNetWorthChange(series("2026-01", [100]))).toEqual([]);
  });

  it("gives each month's net worth and its signed change from the month before", () => {
    expect(monthlyNetWorthChange(series("2025-11", [100, 150, 120]))).toEqual([
      { ym: "2025-12", net: 150, change: 50 },
      { ym: "2026-01", net: 120, change: -30 },
    ]);
  });

  it("reads the same series as the Net worth page, imported history included (story 8)", () => {
    // An imported aggregate asset account closed by a zero snapshot when check-ins began,
    // an imported liability across both periods, and a checked-in account after.
    const accounts: Account[] = [
      { id: "agg", name: "Assets (aggregate history)", class: "asset", kind: "cash" },
      { id: "loan", name: "Mortgage", class: "liability" },
      { id: "hysa", name: "HYSA", class: "asset", kind: "cash" },
    ];
    const snapshots: Snapshot[] = [
      { accountId: "agg", date: "2026-05-31", value: 1_000 },
      { accountId: "loan", date: "2026-05-31", value: 400 },
      { accountId: "agg", date: "2026-06-30", value: 1_100 },
      { accountId: "agg", date: "2026-07-01", value: 0 },
      { accountId: "hysa", date: "2026-07-03", value: 1_200 },
    ];
    expect(monthlyNetWorthChange(monthlyNetWorthSeries(accounts, snapshots))).toEqual([
      { ym: "2026-06", net: 700, change: 100 },
      { ym: "2026-07", net: 800, change: 100 },
    ]);
  });
});

describe("sameMonthComparison", () => {
  // Jan 2023 through Apr 2026: net = 1000 + 10 × month index.
  const nw = series("2023-01", Array.from({ length: 40 }, (_, i) => 1_000 + 10 * i));

  it("returns null for an empty series", () => {
    expect(sameMonthComparison([], 3, "all")).toBeNull();
  });

  it("compares the month in the latest year against each prior year, newest first", () => {
    const result = sameMonthComparison(nw, 3, "all")!;
    expect(result.anchorYm).toBe("2026-03");
    expect(result.availableYearsBack).toBe(3);
    expect(result.rows.map((r) => [r.ym, r.net, r.growthSince])).toEqual([
      ["2026-03", 1_380, 0],
      ["2025-03", 1_260, 120],
      ["2024-03", 1_140, 240],
      ["2023-03", 1_020, 360],
    ]);
  });

  it("gives growth since as a percentage of that year's value", () => {
    const [anchor, lastYear] = sameMonthComparison(nw, 3, 1)!.rows;
    expect(anchor.growthSincePct).toBe(0);
    expect(lastYear.growthSincePct).toBeCloseTo(120 / 1_260);
  });

  it("anchors on last year when the month hasn't happened yet this year (story 14)", () => {
    const result = sameMonthComparison(nw, 6, "all")!;
    expect(result.anchorYm).toBe("2025-06");
    expect(result.rows.map((r) => r.ym)).toEqual(["2025-06", "2024-06", "2023-06"]);
    expect(result.availableYearsBack).toBe(2);
  });

  it("limits to years back, and clamps a request larger than history", () => {
    expect(sameMonthComparison(nw, 3, 2)!.rows.map((r) => r.year)).toEqual([2026, 2025, 2024]);
    expect(sameMonthComparison(nw, 3, 10)!.rows.map((r) => r.year)).toEqual([2026, 2025, 2024, 2023]);
    expect(sameMonthComparison(nw, 3, 0)!.rows.map((r) => r.year)).toEqual([2026]);
  });

  it("skips a prior year whose month falls before the series starts", () => {
    // Series starts May 2023, so March 2023 isn't covered.
    const result = sameMonthComparison(series("2023-05", Array(36).fill(500)), 3, "all")!;
    expect(result.anchorYm).toBe("2026-03");
    expect(result.rows.map((r) => r.year)).toEqual([2026, 2025, 2024]);
  });

  it("returns null when even last year's instance precedes the series", () => {
    // Series is Jun–Aug 2026; May 2026 and May 2025 are both uncovered.
    expect(sameMonthComparison(series("2026-06", [1, 2, 3]), 5, "all")).toBeNull();
  });

  it("reports a null percentage against a zero-value year", () => {
    const result = sameMonthComparison(series("2025-01", [0, ...Array(12).fill(100)]), 1, "all")!;
    expect(result.rows[1]).toEqual({ year: 2025, ym: "2025-01", net: 0, growthSince: 100, growthSincePct: null });
  });

  it("treats a negative earlier value's percentage against its magnitude", () => {
    const result = sameMonthComparison(series("2025-01", [-200, ...Array(12).fill(100)]), 1, 1)!;
    expect(result.rows[1].growthSincePct).toBeCloseTo(300 / 200);
  });
});

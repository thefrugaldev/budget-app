import { describe, expect, it } from "vitest";

import type { YearSavingsRate } from "@/types/trends";

import {
  rollingPeriodName,
  rollingFlowsDetail,
  rollingFlowsSummary,
  savingsRateDetail,
  savingsRateSummary,
} from "./saving-format";

const point = (ym: string, spent: number, saved: number) => ({ ym, spent, saved });
const rate = (year: number, saved: number, income: number): YearSavingsRate => ({
  year,
  saved,
  income,
  rate: income === 0 ? null : saved / income,
});

describe("rollingFlowsDetail", () => {
  it("names the 12 months and gives both totals and the gap", () => {
    expect(rollingFlowsDetail(point("2026-06", 150_000, 250_000))).toEqual({
      title: "12 months to June 2026",
      detail: "Saved $250,000\nSpent $150,000\n$100,000 more saved than spent",
    });
  });

  it("says when more was spent than saved, or the same", () => {
    expect(rollingFlowsDetail(point("2021-01", 90_000, 70_000)).detail).toContain("$20,000 more spent than saved");
    expect(rollingFlowsDetail(point("2021-01", 90_000, 90_000.3)).detail).toContain("as much saved as spent");
  });
});

describe("rollingFlowsSummary", () => {
  const points = Array.from({ length: 13 }, (_, i) =>
    point(`${i === 12 ? 2026 : 2025}-${String(i === 12 ? 1 : i + 1).padStart(2, "0")}`, 100_000, 100_000 + i * 10_000),
  );

  it("describes the latest 12 months and the gap at the start of a trailing range", () => {
    expect(rollingFlowsSummary(points, "1y")).toBe(
      "12 months to January 2026: $220,000 saved and $100,000 spent, $120,000 more saved than spent. " +
        "A year earlier it was as much saved as spent.",
    );
    expect(rollingFlowsSummary(points, "3y")).toContain(" 3 years earlier it was as much saved as spent.");
  });

  it("names the start month for All", () => {
    expect(rollingFlowsSummary(points.slice(0, 2), "all")).toBe(
      "12 months to February 2025: $110,000 saved and $100,000 spent, $10,000 more saved than spent. " +
        "In the 12 months to January 2025 it was as much saved as spent.",
    );
  });

  it("leaves out the comparison with a single point", () => {
    expect(rollingFlowsSummary(points.slice(0, 1))).toBe(
      "12 months to January 2025: $100,000 saved and $100,000 spent, as much saved as spent.",
    );
  });

  it("is empty with no points", () => {
    expect(rollingFlowsSummary([])).toBe("");
  });
});

describe("savingsRateDetail", () => {
  it("gives the rate and what it's made of", () => {
    expect(savingsRateDetail(rate(2025, 30_000, 120_000), false)).toEqual({
      title: "2025",
      detail: "25.0% of gross income\nSaved $30,000 of $120,000",
    });
  });

  it("calls the latest year so far, and says when there's no income", () => {
    expect(savingsRateDetail(rate(2026, 5_000, 0), true)).toEqual({ title: "2026 so far", detail: "No income recorded" });
  });
});

describe("savingsRateSummary", () => {
  it("compares the latest rate with the year before in percentage points", () => {
    expect(savingsRateSummary([rate(2025, 25_000, 100_000), rate(2026, 28_400, 100_000)])).toBe(
      "2026 so far: 28.4% of gross income saved, 3.4 points higher than 2025.",
    );
    expect(savingsRateSummary([rate(2025, 30_000, 100_000), rate(2026, 28_400, 100_000)])).toBe(
      "2026 so far: 28.4% of gross income saved, 1.6 points lower than 2025.",
    );
  });

  it("says the same when the rates match to a tenth of a point", () => {
    expect(savingsRateSummary([rate(2025, 25_000, 100_000), rate(2026, 25_001, 100_000)])).toBe(
      "2026 so far: 25.0% of gross income saved, the same as 2025.",
    );
  });

  it("states only the rate without a comparable earlier year", () => {
    expect(savingsRateSummary([rate(2026, 10_000, 40_000)])).toBe("2026 so far: 25.0% of gross income saved.");
    expect(savingsRateSummary([rate(2025, 1, 0), rate(2026, 10_000, 40_000)])).toBe(
      "2026 so far: 25.0% of gross income saved.",
    );
  });

  it("says when the latest year has no income yet, and is empty with no years", () => {
    expect(savingsRateSummary([rate(2026, 1_000, 0)])).toBe("2026 so far: no income recorded yet.");
    expect(savingsRateSummary([])).toBe("");
  });
});

describe("rolling 12 so far", () => {
  const point = (ym: string) => ({ ym, spent: 100, saved: 300 });

  it("names the 12 months to the month in progress so far", () => {
    expect(rollingPeriodName(point("2026-12"), "2026-12")).toBe("12 months to December 2026 so far");
    expect(rollingPeriodName(point("2026-11"), "2026-12")).toBe("12 months to November 2026");
    expect(rollingFlowsDetail(point("2026-12"), "2026-12").title).toBe("12 months to December 2026 so far");
    expect(rollingFlowsSummary([point("2026-12")], "all", "2026-12")).toMatch(/^12 months to December 2026 so far: /);
  });
});

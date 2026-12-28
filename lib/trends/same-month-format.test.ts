import { describe, expect, it } from "vitest";

import {
  growthSinceAmount,
  growthSincePercent,
  sameMonthPointDetail,
  sameMonthSummary,
} from "./same-month-format";
import type { SameMonthComparison, SameMonthRow } from "@/types/trends";

const row = (over: Partial<SameMonthRow>): SameMonthRow => ({
  year: 2024,
  ym: "2024-06",
  net: 1000,
  growthSince: 500,
  growthSincePct: 0.5,
  ...over,
});

describe("growth since figures", () => {
  it("signs a gain", () => {
    expect(growthSinceAmount(row({}))).toBe("+$500");
    expect(growthSincePercent(row({}))).toBe("+50.0%");
  });

  it("signs a loss with a minus", () => {
    const r = row({ growthSince: -250, growthSincePct: -0.25 });
    expect(growthSinceAmount(r)).toBe("−$250");
    expect(growthSincePercent(r)).toBe("−25.0%");
  });

  it("shows one decimal, as the Sheet does to two", () => {
    expect(growthSincePercent(row({ growthSincePct: 0.22299 }))).toBe("+22.3%");
    expect(growthSincePercent(row({ growthSincePct: 9.7914 }))).toBe("+979.1%");
  });

  it("drops the sign when the change rounds to zero", () => {
    expect(growthSincePercent(row({ growthSince: 2, growthSincePct: 0.0004 }))).toBe("0.0%");
    expect(growthSincePercent(row({ growthSince: -2, growthSincePct: -0.0004 }))).toBe("0.0%");
  });

  it("shows a dash when the year's net worth was zero", () => {
    expect(growthSincePercent(row({ growthSincePct: null }))).toBe("—");
  });
});

describe("sameMonthPointDetail", () => {
  it("titles the month in progress so far", () => {
    const d = sameMonthPointDetail(row({ year: 2026, ym: "2026-12", net: 1500, growthSince: 0, growthSincePct: 0 }), "2026-12", "2026-12");
    expect(d.title).toBe("December 2026 so far · $1,500");
    expect(sameMonthPointDetail(row({ ym: "2025-12", net: 1500 }), "2026-12", "2026-12").title).toBe("December 2025 · $1,500");
  });

  it("labels the compared month itself", () => {
    const d = sameMonthPointDetail(row({ year: 2026, ym: "2026-06", net: 1500, growthSince: 0, growthSincePct: 0 }), "2026-06");
    expect(d).toEqual({ title: "June 2026 · $1,500", detail: "The month being compared" });
  });

  it("states growth from an earlier year to the compared month", () => {
    expect(sameMonthPointDetail(row({}), "2026-06")).toEqual({
      title: "June 2024 · $1,000",
      detail: "+$500 (+50.0%) by June 2026",
    });
  });
});

describe("sameMonthSummary", () => {
  const comparison = (anchorYm: string, years: number): SameMonthComparison => ({
    anchorYm,
    availableYearsBack: years,
    rows: Array.from({ length: years + 1 }, (_, i) => row({ year: 2026 - i, net: 1500 - i * 100 })),
  });

  it("names the month, its value and how many years it is compared with", () => {
    expect(sameMonthSummary(comparison("2026-06", 2), "2026-12")).toBe(
      "June 2026: $1,500. Compared with the same month in 2 earlier years.",
    );
  });

  it("uses the singular for one year", () => {
    expect(sameMonthSummary(comparison("2026-06", 1), "2026-12")).toContain("in 1 earlier year.");
  });

  it("says when there is nothing earlier", () => {
    expect(sameMonthSummary(comparison("2026-06", 0), "2026-12")).toContain("No earlier year to compare yet.");
  });

  it("explains falling back to last year's month (story 14)", () => {
    expect(sameMonthSummary(comparison("2025-09", 1), "2026-06")).toBe(
      "September 2025: $1,500. Compared with the same month in 1 earlier year. " +
        "September 2026 isn't recorded yet, so this uses September 2025.",
    );
  });
});

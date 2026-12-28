import { describe, expect, it } from "vitest";

import type { MonthlyTrendPoint } from "@/types/budget";
import type { YearMonthSeries } from "@/types/trends";

import { compareChoices, comparedRows, completeEarlierYears, earlierYearsBand } from "./compare";

/** A continuous monthly series from `from` to `to` ("YYYY-MM"), spending 1 a month. */
function months(from: string, to: string): MonthlyTrendPoint[] {
  const out: MonthlyTrendPoint[] = [];
  let [y, m] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    out.push({ ym: `${y}-${String(m).padStart(2, "0")}`, spent: 1, saved: 0 });
    m++;
    if (m > 12) [y, m] = [y + 1, 1];
  }
  return out;
}

const row = (year: number, values: (number | null)[]): YearMonthSeries => ({
  year,
  values: [...values, ...Array(12 - values.length).fill(null)],
});

describe("completeEarlierYears", () => {
  it("keeps earlier years with every month, leaving out a mid-year start and the latest year", () => {
    expect(completeEarlierYears(months("2019-05", "2026-03"))).toEqual([2020, 2021, 2022, 2023, 2024, 2025]);
    expect(completeEarlierYears(months("2019-01", "2020-12"))).toEqual([2019]);
  });

  it("is empty without data", () => {
    expect(completeEarlierYears([])).toEqual([]);
  });
});

describe("compareChoices", () => {
  it("offers every earlier year, newest first, and the complete ones for the range", () => {
    expect(compareChoices(months("2022-07", "2026-03"))).toEqual({
      choosable: [2025, 2024, 2023, 2022],
      rangeYears: [2023, 2024, 2025],
    });
  });

  it("hides the range with fewer than two complete earlier years", () => {
    expect(compareChoices(months("2024-07", "2026-03"))).toEqual({ choosable: [2025, 2024], rangeYears: [] });
    expect(compareChoices(months("2026-01", "2026-03"))).toEqual({ choosable: [], rangeYears: [] });
  });
});

describe("comparedRows", () => {
  const rows = [2021, 2022, 2023, 2024, 2025, 2026].map((y) => row(y, [y]));
  const years = (rs: YearMonthSeries[]) => rs.map((r) => r.year);

  it("draws this year and the two before it by default", () => {
    expect(years(comparedRows(rows, { kind: "last2" }))).toEqual([2024, 2025, 2026]);
  });

  it("draws this year alone over the range", () => {
    expect(years(comparedRows(rows, { kind: "range" }))).toEqual([2026]);
  });

  it("draws the chosen years with this year, oldest first", () => {
    expect(years(comparedRows(rows, { kind: "years", years: [2024, 2021] }))).toEqual([2021, 2024, 2026]);
  });

  it("is empty without rows", () => {
    expect(comparedRows([], { kind: "last2" })).toEqual([]);
  });
});

describe("earlierYearsBand", () => {
  it("takes each month's low and high across the range years only", () => {
    const rows = [row(2023, [5, 9]), row(2024, [7, 2]), row(2025, [6, 4]), row(2026, [100, 100])];
    expect(earlierYearsBand(rows, [2023, 2024, 2025])).toEqual({
      years: [2023, 2024, 2025],
      low: [5, 2, ...Array(10).fill(null)],
      high: [7, 9, ...Array(10).fill(null)],
    });
  });

  it("builds a missing month from the years that have it, and leaves it empty when none do", () => {
    const rows = [row(2023, [5, null, null]), row(2024, [7, 3, null]), row(2025, [null, 8, null])];
    expect(earlierYearsBand(rows, [2023, 2024, 2025])).toEqual({
      years: [2023, 2024, 2025],
      low: [5, 3, ...Array(10).fill(null)],
      high: [7, 8, ...Array(10).fill(null)],
    });
  });

  it("is empty when no row is in the range", () => {
    const band = earlierYearsBand([row(2026, [1, 2])], [2023]);
    expect(band).toEqual({ years: [], low: Array(12).fill(null), high: Array(12).fill(null) });
  });
});

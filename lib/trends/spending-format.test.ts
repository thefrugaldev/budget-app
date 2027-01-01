import { describe, expect, it } from "vitest";

import type { YearExpenseTotals, YearMonthSeries } from "@/types/trends";

import {
  bandValue,
  earlierRangeLabel,
  expensesByYearDetail,
  expensesByYearSummary,
  leadingYearCount,
  monthlyExpensesSummary,
  rangeStandoutSentence,
  spendingPaceSummary,
  throughSpan,
  yearLines,
  yearMonthDetail,
  yearMonthValue,
} from "./spending-format";

const totals = (year: number, fullYear: number, throughMonth: number): YearExpenseTotals => ({
  year,
  fullYear,
  throughMonth,
});

/** Twelve slots: the given values from January, then `null` (not happened yet). */
const months = (year: number, values: number[]): YearMonthSeries => ({
  year,
  values: Array.from({ length: 12 }, (_, i) => values[i] ?? null),
});

describe("throughSpan", () => {
  it("names January through the chosen month", () => {
    expect(throughSpan(4)).toBe("Jan–Apr");
    expect(throughSpan(12)).toBe("Jan–Dec");
  });

  it("names January alone without a range", () => {
    expect(throughSpan(1)).toBe("Jan");
  });
});

describe("expensesByYearDetail", () => {
  it("gives a past year's full-year and Jan–month totals", () => {
    expect(expensesByYearDetail(totals(2025, 147_000, 48_000), 4, false)).toEqual({
      title: "2025",
      detail: "Full year $147,000\nJan–Apr $48,000",
    });
  });

  it("drops the Jan–Dec line, which would repeat the full year (#236 story 37)", () => {
    expect(expensesByYearDetail(totals(2025, 147_000, 147_000), 12, false)).toEqual({
      title: "2025",
      detail: "Full year $147,000",
    });
  });

  it("calls the latest year's total year to date", () => {
    expect(expensesByYearDetail(totals(2026, 150_000, 55_000), 4, true)).toEqual({
      title: "2026 so far",
      detail: "Year to date $150,000\nJan–Apr $55,000",
    });
  });
});

describe("expensesByYearSummary", () => {
  const rows = [totals(2024, 166_000, 58_000), totals(2025, 147_000, 48_000), totals(2026, 150_000, 55_200)];

  it("compares the latest year's Jan–month spending with the year before", () => {
    expect(expensesByYearSummary(rows, 4, "2026-11")).toBe(
      "Jan–Apr 2026: $55,200, $7,200 more (+15.0%) than Jan–Apr 2025.",
    );
  });

  it("says less when spending fell", () => {
    const fell = [totals(2025, 100_000, 50_000), totals(2026, 90_000, 40_000)];
    expect(expensesByYearSummary(fell, 6, "2026-11")).toBe(
      "Jan–Jun 2026: $40,000, $10,000 less (−20.0%) than Jan–Jun 2025.",
    );
  });

  it("says the same when the totals match to the dollar", () => {
    const same = [totals(2025, 100_000, 40_000.2), totals(2026, 90_000, 40_000)];
    expect(expensesByYearSummary(same, 6, "2026-11")).toBe("Jan–Jun 2026: $40,000, the same as Jan–Jun 2025.");
  });

  it("says when the chosen month is past the latest month recorded", () => {
    expect(expensesByYearSummary(rows, 12, "2026-11")).toBe(
      "Jan–Dec 2026: $55,200, $7,200 more (+15.0%) than Jan–Dec 2025. 2026 is only recorded through November.",
    );
  });

  it("states only the total when there is no earlier year", () => {
    expect(expensesByYearSummary([totals(2026, 9_000, 9_000)], 3, "2026-03")).toBe("Jan–Mar 2026: $9,000.");
  });

  it("is empty with no years", () => {
    expect(expensesByYearSummary([], 3, "2026-03")).toBe("");
  });
});

describe("yearLines", () => {
  it("lists years newest first, coloured by the tones in that order", () => {
    const lines = yearLines([months(2024, [1]), months(2025, [2]), months(2026, [3])], ["now", "last", "older"]);
    expect(lines.map((l) => l.label)).toEqual(["2026", "2025", "2024"]);
    expect(lines.map((l) => l.colorClass)).toEqual(["now", "last", "older"]);
    expect(lines[0].values[0]).toBe(3);
  });

  it("repeats the last tone past the end", () => {
    const lines = yearLines([months(2024, [1]), months(2025, [2]), months(2026, [3])], ["now", "past"]);
    expect(lines.map((l) => l.colorClass)).toEqual(["now", "past", "past"]);
  });
});

describe("yearMonthDetail", () => {
  const rows = [months(2025, [10, 20, 30]), months(2026, [15, 25])];

  it("names the month and gives each year's value, newest first", () => {
    expect(yearMonthDetail(rows, 1)).toEqual({ title: "February", detail: "2026 $25.00\n2025 $20.00" });
  });

  it("leaves out a year whose month hasn't happened yet", () => {
    expect(yearMonthDetail(rows, 2)).toEqual({ title: "March", detail: "2025 $30.00" });
  });

  it("says no data when no year has the month", () => {
    expect(yearMonthDetail(rows, 11)).toEqual({ title: "December", detail: "No data" });
  });
});

describe("spendingPaceSummary", () => {
  it("compares the running total so far with the year before at the same month", () => {
    const rows = [months(2025, [10_000, 20_000, 30_000]), months(2026, [12_000, 24_000])];
    expect(spendingPaceSummary(rows)).toBe(
      "Through Feb 2026: $24,000 spent so far, $4,000 more (+20.0%) than through Feb 2025.",
    );
  });

  it("states only the total without an earlier year", () => {
    expect(spendingPaceSummary([months(2026, [12_000])])).toBe("Through Jan 2026: $12,000 spent so far.");
  });

  it("is empty with no data", () => {
    expect(spendingPaceSummary([])).toBe("");
    expect(spendingPaceSummary([months(2026, [])])).toBe("");
  });
});

describe("monthlyExpensesSummary", () => {
  it("names the latest year's highest month", () => {
    const rows = [months(2025, [50_000]), months(2026, [9_000, 17_000, 11_000])];
    expect(monthlyExpensesSummary(rows)).toBe("Highest month in 2026 so far: February, $17,000.");
  });

  it("skips months with no value, even a leading one", () => {
    const rows = [{ year: 2026, values: [null, 4_000, 7_000, ...Array(9).fill(null)] }];
    expect(monthlyExpensesSummary(rows)).toBe("Highest month in 2026 so far: March, $7,000.");
  });

  it("is empty with no data", () => {
    expect(monthlyExpensesSummary([])).toBe("");
  });
});

describe("the month in progress", () => {
  it("flags the year in progress' line", () => {
    const lines = yearLines([months(2025, [10, 20]), months(2026, [15])], ["a", "b"], "2026-01");
    expect(lines.map((l) => [l.label, l.inProgress])).toEqual([["2026", true], ["2025", false]]);
    expect(yearLines([months(2026, [15])], ["a"]).map((l) => l.inProgress)).toEqual([false]);
  });

  it("says so far for the month in progress only", () => {
    expect(yearMonthValue(4_200, 2026, 11, "2026-12")).toBe("$4,200 so far");
    expect(yearMonthValue(4_200, 2025, 11, "2026-12")).toBe("$4,200");
    expect(yearMonthValue(4_200, 2026, 10, "2026-12")).toBe("$4,200");
    const rows = [months(2025, [1_000, 2_000]), months(2026, [1_500, 2_500])];
    expect(yearMonthDetail(rows, 1, "2026-02").detail).toBe("2026 $2,500 so far\n2025 $2,000");
  });

  it("leaves the month in progress out of the highest month", () => {
    const rows = [months(2026, [9_000, 17_000, 30_000])];
    expect(monthlyExpensesSummary(rows, "2026-03")).toBe("Highest month in 2026 so far: February, $17,000.");
    expect(monthlyExpensesSummary(rows)).toBe("Highest month in 2026 so far: March, $30,000.");
  });

  it("labels the month in progress when it's the only month", () => {
    expect(monthlyExpensesSummary([months(2026, [9_000])], "2026-01")).toBe("Only January 2026 so far: $9,000.");
  });
});

describe("earlier years' range wording", () => {
  const band = {
    years: [2019, 2020, 2021],
    low: [100, 100, 100, ...Array(9).fill(null)],
    high: [200, 200, 200, ...Array(9).fill(null)],
  };
  const latest = (values: (number | null)[]) => [{ year: 2026, values: [...values, ...Array(12 - values.length).fill(null)] }];

  it("names the range by its years and gives a month's low to high", () => {
    expect(earlierRangeLabel(band)).toBe("2019–2021 range");
    expect(earlierRangeLabel({ ...band, years: [2024] })).toBe("2024 range");
    expect(bandValue(band, 0)).toBe("$100–$200");
    expect(bandValue(band, 5)).toBeNull();
  });

  it("adds the range to the tooltip", () => {
    expect(yearMonthDetail(latest([150]), 0, undefined, band).detail).toBe("2026 $150\n2019–2021 range $100–$200");
  });

  it("says which months fall above or below the range", () => {
    expect(rangeStandoutSentence(latest([250, 150, 250]), band)).toBe("Above the 2019–2021 range in January and March.");
    expect(rangeStandoutSentence(latest([250, 50, 150]), band)).toBe(
      "Above the 2019–2021 range in January; below it in February.",
    );
    expect(rangeStandoutSentence(latest([50, 150]), band)).toBe("Below the 2019–2021 range in January.");
    expect(rangeStandoutSentence(latest([150, 120]), band)).toBe("Within the 2019–2021 range every month so far.");
  });

  it("leaves out the month in progress, and is empty with nothing to compare", () => {
    expect(rangeStandoutSentence(latest([150, 999]), band, "2026-02")).toBe("Within the 2019–2021 range every month so far.");
    expect(rangeStandoutSentence(latest([999]), band, "2026-01")).toBe("");
    expect(rangeStandoutSentence([], band)).toBe("");
  });
});

describe("leadingYearCount", () => {
  const months = (n: number) => Array.from({ length: 12 }, (_, i) => (i < n ? 1_000 : null));
  const rows = (n: number): YearMonthSeries[] => [
    { year: 2025, values: months(12) },
    { year: 2026, values: months(12) },
    { year: 2027, values: months(n) },
  ];

  it("leads with last year too while this year has under two months", () => {
    expect(leadingYearCount(rows(0), "2027-01")).toBe(2);
    expect(leadingYearCount(rows(1), "2027-01")).toBe(2);
  });

  it("leads with this year alone from its second month", () => {
    expect(leadingYearCount(rows(2), "2027-02")).toBe(1);
  });

  it("leads with one line when the newest year is complete or alone", () => {
    expect(leadingYearCount(rows(12).slice(0, 2), "2027-01")).toBe(1);
    expect(leadingYearCount([{ year: 2027, values: months(1) }], "2027-01")).toBe(1);
  });
});

"use client";

import { compareChoices, monthlyExpensesByYear, monthlyExpensesSummary } from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";

import { YearMonthLines } from "./YearMonthLines";

/**
 * Monthly expenses by year (#216 C8; stories 21, 22): each month's spending
 * this year against the same month in the years Compare with picks (#236
 * chunk 12; shared with Spending pace, by default the two years before), so
 * an unusual month stands out. Reads Compare with from the URL, so it needs a
 * `<Suspense>` boundary.
 */
export function MonthlyExpensesByYear({ flows, currentYm }: { flows: MonthlyTrendPoint[]; currentYm: string }) {
  const { choosable, rangeYears } = compareChoices(flows);
  return (
    <YearMonthLines
      currentYm={currentYm}
      rows={monthlyExpensesByYear(flows)}
      choosable={choosable}
      rangeYears={rangeYears}
      name="Monthly expenses, by year"
      summarize={(rows) => monthlyExpensesSummary(rows, currentYm)}
    />
  );
}

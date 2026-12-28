"use client";

import { compareChoices, runningExpensesByYear, spendingPaceSummary } from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";

import { YearMonthLines } from "./YearMonthLines";

/**
 * Spending pace (#216 C7; stories 20, 22): the running total of expenses since
 * January for this year against the years Compare with picks (#236 chunk 12;
 * by default the two before it), so a line below last year's means spending
 * less so far. Same expense definition as Pulse. Reads Compare with from the
 * URL, so it needs a `<Suspense>` boundary.
 */
export function SpendingPace({ flows, currentYm }: { flows: MonthlyTrendPoint[]; currentYm: string }) {
  const { choosable, rangeYears } = compareChoices(flows);
  return (
    <YearMonthLines
      currentYm={currentYm}
      rows={runningExpensesByYear(flows)}
      choosable={choosable}
      rangeYears={rangeYears}
      name="Running total of expenses since January, by year"
      summarize={spendingPaceSummary}
    />
  );
}

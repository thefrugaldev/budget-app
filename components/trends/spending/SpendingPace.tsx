import { runningExpensesByYear, spendingPaceSummary } from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";

import { YearMonthLines } from "./YearMonthLines";

/**
 * Spending pace (#216 C7; stories 20, 22): the running total of expenses since
 * January for this year and the two before it, so a line below last year's
 * means spending less so far. Same expense definition as Pulse.
 */
export function SpendingPace({ flows, currentYm }: { flows: MonthlyTrendPoint[]; currentYm: string }) {
  const rows = runningExpensesByYear(flows, 3);
  return (
    <YearMonthLines
      currentYm={currentYm}
      rows={rows}
      name="Running total of expenses since January, by year"
      summary={spendingPaceSummary(rows)}
    />
  );
}

import { monthlyExpensesByYear, monthlyExpensesSummary } from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";

import { YearMonthLines } from "./YearMonthLines";

/**
 * Monthly expenses by year (#216 C8; stories 21, 22): each month's spending
 * this year against the same month in the two years before, so an unusual
 * month stands out. Same three years as the spending-pace chart beside it.
 */
export function MonthlyExpensesByYear({ flows }: { flows: MonthlyTrendPoint[] }) {
  const rows = monthlyExpensesByYear(flows, 3);
  return (
    <YearMonthLines
      rows={rows}
      name="Monthly expenses, by year"
      summary={monthlyExpensesSummary(rows)}
    />
  );
}

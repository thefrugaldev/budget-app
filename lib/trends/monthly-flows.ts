import { rangeTrend } from "@/lib/budget";
import type { Category, MonthlyTrendPoint, Transaction } from "@/types/budget";

/**
 * The full monthly spent/saved series every spending and saving Trends chart
 * derives from (#216): one point per month, oldest first, from the household's
 * first expense/savings activity through `endYm` inclusive (normally the current
 * month). Delegates the per-month bucketing to `rangeTrend`, so Trends uses the
 * exact expense/savings definition Pulse does (expense vs. savings by category
 * kind, income ignored, signed refunds/withdrawals netted — story 26).
 *
 * Returns `[]` when there is no expense/savings activity on or before `endYm`.
 * Pure; no I/O.
 */
export function monthlyFlows(
  transactions: Transaction[],
  categories: Category[],
  endYm: string,
): MonthlyTrendPoint[] {
  const flowIds = new Set(
    categories.filter((c) => c.kind === "expense" || c.kind === "savings").map((c) => c.id),
  );
  let firstYm: string | undefined;
  for (const t of transactions) {
    if (!flowIds.has(t.categoryId)) continue;
    const ym = t.date.slice(0, 7);
    if (ym > endYm) continue;
    if (firstYm === undefined || ym < firstYm) firstYm = ym;
  }
  if (firstYm === undefined) return [];
  return rangeTrend(transactions, categories, firstYm, endYm);
}

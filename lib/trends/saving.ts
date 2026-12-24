import { computeIncomeForRange, computeSavingsRate } from "@/lib/budget";
import type { Category, CategoryTarget, MonthlyTrendPoint, Transaction } from "@/types/budget";
import type { YearSavingsRate } from "@/types/trends";

/**
 * Saving-section calculations for the Trends page (#216 C9–C10). Pure; no I/O.
 */

/**
 * The last `months` points (default 12) of the `monthlyFlows` series —
 * expenses next to savings for each month, oldest first (C9, story 27). The
 * series is continuous, so this is simply its tail; fewer points come back
 * when the history is shorter.
 */
export function trailingFlows(points: MonthlyTrendPoint[], months = 12): MonthlyTrendPoint[] {
  return points.slice(-months);
}

/**
 * Savings rate per calendar year in the series, using the app's definition —
 * saved ÷ gross income (CONTEXT.md "Savings rate"), the same `computeIncomeForRange`
 * and `computeSavingsRate` Pulse uses — so Trends never disagrees with Pulse or
 * FIRE (C10, story 28). `saved` comes from the `monthlyFlows` series, so a
 * year's saved and its rate stay consistent with the other Trends charts. The
 * latest year's income is paycheck-aware through `today`, as on Pulse.
 */
export function savingsRateByYear(
  points: MonthlyTrendPoint[],
  incomeCategories: Category[],
  targets: CategoryTarget[],
  transactions: Transaction[],
  today = new Date(),
): YearSavingsRate[] {
  const savedByYear = new Map<number, number>();
  for (const p of points) {
    const year = Number(p.ym.slice(0, 4));
    savedByYear.set(year, (savedByYear.get(year) ?? 0) + p.saved);
  }
  return [...savedByYear.entries()].map(([year, saved]) => {
    const income = computeIncomeForRange(
      incomeCategories,
      targets,
      transactions,
      `${year}-01`,
      `${year}-12`,
      today,
    );
    return { year, saved, income, rate: computeSavingsRate(income, saved) };
  });
}

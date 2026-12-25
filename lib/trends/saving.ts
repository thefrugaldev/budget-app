import { computeIncomeForRange, computeSavingsRate } from "@/lib/budget";
import type { Category, CategoryTarget, MonthlyTrendPoint, Transaction } from "@/types/budget";
import type { YearSavingsRate } from "@/types/trends";

/**
 * Saving-section calculations for the Trends page (#216 C9–C10). Pure; no I/O.
 */

/**
 * Rolling totals of expenses and savings (C9, story 23): for each month, the
 * sum of that month and the `window - 1` before it (default 12, a trailing
 * year), so one-off months don't distort the trend. Oldest first; the series
 * starts at the first month with a full window behind it, so it is
 * `window - 1` points shorter than the input (empty when history is shorter
 * than one window).
 */
export function rollingFlows(points: MonthlyTrendPoint[], window = 12): MonthlyTrendPoint[] {
  const out: MonthlyTrendPoint[] = [];
  let spent = 0;
  let saved = 0;
  points.forEach((p, i) => {
    spent += p.spent;
    saved += p.saved;
    if (i >= window) {
      spent -= points[i - window].spent;
      saved -= points[i - window].saved;
    }
    if (i >= window - 1) out.push({ ym: p.ym, spent, saved });
  });
  return out;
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

import type { MonthlyTrendPoint } from "@/types/budget";
import type { YearExpenseTotals, YearMonthSeries } from "@/types/trends";

/**
 * Spending-section calculations for the Trends page (#216 C6–C8). Each takes
 * the continuous monthly series from `monthlyFlows` (oldest first) and reads
 * only its `spent` values. Pure; no I/O.
 */

const yearOf = (ym: string) => Number(ym.slice(0, 4));
const monthOf = (ym: string) => Number(ym.slice(5, 7));

/** Calendar years present in the series, ascending. */
function yearsIn(points: MonthlyTrendPoint[]): number[] {
  if (points.length === 0) return [];
  const first = yearOf(points[0].ym);
  const last = yearOf(points[points.length - 1].ym);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

/** The last `count` years of the series (all years when `count` is omitted). */
function lastYears(points: MonthlyTrendPoint[], count?: number): number[] {
  const years = yearsIn(points);
  return count === undefined ? years : years.slice(-count);
}

/**
 * Expenses per calendar year, both for the full year and for January through
 * `throughMonth` (1–12) inclusive — so a partial latest year compares fairly
 * against the same span of every earlier year (C6, story 22). The latest
 * year's `fullYear` is its year-to-date total. A year whose data starts
 * mid-year sums only the months it has.
 */
export function expensesByYear(
  points: MonthlyTrendPoint[],
  throughMonth: number,
): YearExpenseTotals[] {
  const totals = new Map<number, YearExpenseTotals>(
    yearsIn(points).map((year) => [year, { year, fullYear: 0, throughMonth: 0 }]),
  );
  for (const p of points) {
    const row = totals.get(yearOf(p.ym))!;
    row.fullYear += p.spent;
    if (monthOf(p.ym) <= throughMonth) row.throughMonth += p.spent;
  }
  return [...totals.values()];
}

/**
 * Where Expenses per year marks a year's Jan–through-month total (#236 chunk 9,
 * stories 36, 37), or `null` for no marker. The column is the full year, so
 * the marker only earns its place where it says something the column doesn't:
 *
 *   - none at all when `throughMonth` is December (it would equal the column);
 *   - none on the latest year when the span covers every month it has
 *     recorded (`lastYm`), since its column already is that total;
 *   - none on the first year when the span ends before its first recorded
 *     month (`firstYm`), which would read as a $0 spend rather than no data.
 */
export function throughReference(
  row: YearExpenseTotals,
  throughMonth: number,
  firstYm: string,
  lastYm: string,
): number | null {
  if (throughMonth >= 12) return null;
  if (row.year === yearOf(lastYm) && throughMonth >= monthOf(lastYm)) return null;
  if (row.year === yearOf(firstYm) && throughMonth < monthOf(firstYm)) return null;
  return row.throughMonth;
}

/**
 * Month-by-month expenses for each of the last `yearCount` years (all years
 * when omitted), January-indexed. Months after the series' last month are
 * `null`; months before the series' first month are `0` (C8, story 25).
 */
export function monthlyExpensesByYear(
  points: MonthlyTrendPoint[],
  yearCount?: number,
): YearMonthSeries[] {
  return lastYears(points, yearCount).map((year) => ({
    year,
    values: monthSlots(points, year, (spent) => spent),
  }));
}

/**
 * Running total of expenses since January for each of the last `yearCount`
 * years (all years when omitted; Compare with picks which to draw, #236
 * chunk 12), January-indexed. Months
 * after the series' last month are `null` so the current year's line stops at
 * today (C7, story 24).
 */
export function runningExpensesByYear(
  points: MonthlyTrendPoint[],
  yearCount?: number,
): YearMonthSeries[] {
  return lastYears(points, yearCount).map((year) => {
    let running = 0;
    return {
      year,
      values: monthSlots(points, year, (spent) => (running += spent)),
    };
  });
}

/**
 * Twelve slots for `year`, each `project(spent)` in month order. `project` is
 * called once per present month in order (so a running accumulator works);
 * months before the series starts contribute `0` spend, months after it ends
 * are `null`.
 */
function monthSlots(
  points: MonthlyTrendPoint[],
  year: number,
  project: (spent: number) => number,
): (number | null)[] {
  const lastYm = points[points.length - 1].ym;
  const spentByYm = new Map(points.map((p) => [p.ym, p.spent]));
  return Array.from({ length: 12 }, (_, i) => {
    const ym = `${year}-${String(i + 1).padStart(2, "0")}`;
    if (ym > lastYm) return null;
    return project(spentByYm.get(ym) ?? 0);
  });
}

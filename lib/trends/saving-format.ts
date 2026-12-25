import { fmt, fmtPct, monthLabel } from "@/lib/budget";
import type { MonthlyTrendPoint } from "@/types/budget";
import type { PointDetail } from "@/types/charts";
import type { YearSavingsRate } from "@/types/trends";

/**
 * Words for the saving charts (#216 C9, C10; stories 23, 24): tooltips and
 * one-sentence summaries for the rolling 12-month totals and the savings rate
 * by year. Differences are said as "more" / "less" / "higher" / "lower" in
 * text, never color alone. The latest year is the one in progress, so it
 * reads "so far". Pure.
 */

export const ROLLING_SAVED_LABEL = "Savings, last 12 months";
export const ROLLING_SPENT_LABEL = "Expenses, last 12 months";
export const SAVINGS_RATE_LABEL = "Savings rate";

/** "$5,000 more saved than spent" / "$5,000 more spent than saved" / "as much saved as spent". */
function gapWords(point: MonthlyTrendPoint): string {
  const gap = point.saved - point.spent;
  if (Math.round(gap) === 0) return "as much saved as spent";
  return `${fmt(Math.abs(gap))} more ${gap > 0 ? "saved than spent" : "spent than saved"}`;
}

/** Hover/focus text for one month of the rolling totals (C9). */
export function rollingFlowsDetail(point: MonthlyTrendPoint): PointDetail {
  return {
    title: `12 months to ${monthLabel(point.ym)}`,
    detail: [`Saved ${fmt(point.saved)}`, `Spent ${fmt(point.spent)}`, gapWords(point)].join("\n"),
  };
}

/**
 * One sentence on the latest 12 months, and on the gap a year before, so a
 * widening or narrowing gap is said in words: "12 months to November 2026:
 * $250,000 saved and $150,000 spent, $100,000 more saved than spent. A year
 * earlier it was $80,000 more saved than spent." Empty with no points.
 */
export function rollingFlowsSummary(points: MonthlyTrendPoint[]): string {
  const latest = points.at(-1);
  if (!latest) return "";
  const head =
    `12 months to ${monthLabel(latest.ym)}: ${fmt(latest.saved)} saved and ` +
    `${fmt(latest.spent)} spent, ${gapWords(latest)}.`;
  const yearBefore = points.at(-13);
  return yearBefore ? `${head} A year earlier it was ${gapWords(yearBefore)}.` : head;
}

/** "2026 so far" for the year in progress, otherwise the year. */
const yearName = (row: YearSavingsRate, isLatest: boolean) =>
  isLatest ? `${row.year} so far` : String(row.year);

/** Hover/focus text for one year's savings rate (C10). */
export function savingsRateDetail(row: YearSavingsRate, isLatest: boolean): PointDetail {
  return {
    title: yearName(row, isLatest),
    detail:
      row.rate === null
        ? "No income recorded"
        : `${fmtPct(row.rate)} of gross income\nSaved ${fmt(row.saved)} of ${fmt(row.income)}`,
  };
}

/**
 * One sentence on the latest year's savings rate against the year before, in
 * percentage points: "2026 so far: 28.4% of gross income saved, 3.1 points
 * higher than 2025." Empty with no years.
 */
export function savingsRateSummary(rows: YearSavingsRate[]): string {
  const latest = rows.at(-1);
  if (!latest) return "";
  const name = yearName(latest, true);
  if (latest.rate === null) return `${name}: no income recorded yet.`;
  const head = `${name}: ${fmtPct(latest.rate)} of gross income saved`;
  const prior = rows.at(-2);
  if (!prior || prior.rate === null) return `${head}.`;
  const points = Math.round((latest.rate - prior.rate) * 1000) / 10;
  if (points === 0) return `${head}, the same as ${prior.year}.`;
  return `${head}, ${Math.abs(points).toFixed(1)} points ${points > 0 ? "higher" : "lower"} than ${prior.year}.`;
}

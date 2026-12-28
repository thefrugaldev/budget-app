import { fmt, fmtPct, monthLabel } from "@/lib/budget";
import type { MonthlyTrendPoint } from "@/types/budget";
import type { PointDetail } from "@/types/charts";
import type { TrendsRange, YearSavingsRate } from "@/types/trends";

import { isMonthInProgress, soFar } from "./in-progress";
import { rangeStartWords } from "./range";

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
/** Legend names for the shaded gap's two tones (#236 chunk 11), in the same words as `gapWords`. */
export const GAP_SAVED_AHEAD_LABEL = "More saved than spent";
export const GAP_SPENT_AHEAD_LABEL = "More spent than saved";

/** "$5,000 more saved than spent" / "$5,000 more spent than saved" / "as much saved as spent". */
function gapWords(point: MonthlyTrendPoint): string {
  const gap = point.saved - point.spent;
  if (Math.round(gap) === 0) return "as much saved as spent";
  return `${fmt(Math.abs(gap))} more ${gap > 0 ? "saved than spent" : "spent than saved"}`;
}

/** "12 months to December 2026", with "so far" when it ends in the month in progress (#236 chunk 7). */
export function rollingPeriodName(point: MonthlyTrendPoint, currentYm?: string): string {
  const name = `12 months to ${monthLabel(point.ym)}`;
  return currentYm ? soFar(name, isMonthInProgress(point.ym, currentYm)) : name;
}

/** Hover/focus text for one month of the rolling totals (C9). */
export function rollingFlowsDetail(point: MonthlyTrendPoint, currentYm?: string): PointDetail {
  return {
    title: rollingPeriodName(point, currentYm),
    detail: [`Saved ${fmt(point.saved)}`, `Spent ${fmt(point.spent)}`, gapWords(point)].join("\n"),
  };
}

/**
 * One sentence on the latest rolling 12 months and the gap at the start of
 * the window drawn (C9; #236 story 15): "12 months to June 2026: $X saved and
 * $Y spent, $Z more saved than spent. 3 years earlier it was …". For All, or a
 * range covering the whole history, the start is named by its month. `points`
 * is the window, oldest first; a single point has no start to compare. The
 * latest period says "so far" when it ends in the month in progress.
 */
export function rollingFlowsSummary(
  points: MonthlyTrendPoint[],
  range: TrendsRange = "all",
  currentYm?: string,
): string {
  const latest = points.at(-1);
  if (!latest) return "";
  const head =
    `${rollingPeriodName(latest, currentYm)}: ${fmt(latest.saved)} saved and ` +
    `${fmt(latest.spent)} spent, ${gapWords(latest)}.`;
  const first = points[0];
  if (points.length < 2) return head;
  const start = rangeStartWords(range) ?? `In the 12 months to ${monthLabel(first.ym)}`;
  return `${head} ${start} it was ${gapWords(first)}.`;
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

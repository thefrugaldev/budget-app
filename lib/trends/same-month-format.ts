import { fmt, monthLabel } from "@/lib/budget";
import type { PointDetail } from "@/types/charts";
import type { SameMonthComparison, SameMonthRow } from "@/types/trends";

/**
 * Words for the same-month chart (#216 C3, stories 14–15): the growth-since
 * figures its table and tooltips show, and the note that explains a fallback
 * anchor. The sign carries the direction in text, never color alone. Pure.
 */

const signOf = (n: number) => (n < 0 ? "−" : "+");

/** "+$12,000" / "−$3,000": growth since a year, signed. */
export function growthSinceAmount(row: SameMonthRow): string {
  return `${signOf(row.growthSince)}${fmt(Math.abs(row.growthSince))}`;
}

/**
 * "+42.3%" / "−8.1%", to one decimal. A change that rounds to zero reads
 * "0.0%", unsigned, rather than "+0.0%" or "−0.0%". "—" when that year's net
 * worth was zero.
 */
export function growthSincePercent(row: SameMonthRow): string {
  if (row.growthSincePct === null) return "—";
  const tenths = Math.round(Math.abs(row.growthSincePct * 1000));
  const text = `${(tenths / 10).toFixed(1)}%`;
  return tenths === 0 ? text : `${signOf(row.growthSincePct)}${text}`;
}

/**
 * Hover/focus text for one year's column: the month and its net worth, then
 * growth from it to the compared month (the anchor row says it is the one
 * being compared).
 */
export function sameMonthPointDetail(row: SameMonthRow, anchorYm: string): PointDetail {
  const title = `${monthLabel(row.ym)} · ${fmt(row.net)}`;
  if (row.ym === anchorYm) return { title, detail: "The month being compared" };
  return {
    title,
    detail: `${growthSinceAmount(row)} (${growthSincePercent(row)}) by ${monthLabel(anchorYm)}`,
  };
}

/**
 * One sentence on what the chart compares. When the chosen month hasn't
 * happened yet in the latest year, it says so and names the year used instead
 * (story 14), so the shift is never silent. `qualifier` (for example "assets
 * only", #216 chunk 10) is set in parentheses beside the compared figure.
 */
export function sameMonthSummary(comparison: SameMonthComparison, latestYm: string, qualifier?: string): string {
  const prior = comparison.rows.length - 1;
  const against =
    prior === 0 ? "No earlier year to compare yet." : `Compared with the same month in ${prior} earlier year${prior === 1 ? "" : "s"}.`;
  const anchor = monthLabel(comparison.anchorYm);
  const fallback =
    comparison.anchorYm.slice(0, 4) < latestYm.slice(0, 4)
      ? ` ${anchor.split(" ")[0]} ${latestYm.slice(0, 4)} isn't recorded yet, so this uses ${anchor}.`
      : "";
  const figure = `${fmt(comparison.rows[0].net)}${qualifier ? ` (${qualifier})` : ""}`;
  return `${anchor}: ${figure}. ${against}${fallback}`;
}

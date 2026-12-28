import { fmt, fmtSigned, fmtSignedPct, monthLabel } from "@/lib/budget";
import type { PointDetail } from "@/types/charts";
import type { SameMonthComparison, SameMonthRow } from "@/types/trends";

import { isMonthInProgress, soFar } from "./in-progress";
import { annualisedGrowth } from "./net-worth";

/**
 * Words for the same-month chart (#216 C3, stories 14–15): the growth-since
 * figures its table and tooltips show, and the note that explains a fallback
 * anchor. The sign carries the direction in text, never color alone. Pure.
 */

/** "+$12,000" / "−$3,000": growth since a year, signed. */
export function growthSinceAmount(row: SameMonthRow): string {
  return fmtSigned(row.growthSince);
}

/**
 * "+42.3%" / "−8.1%", to one decimal ("0.0%" when it rounds to zero). "—" when
 * that year's net worth was zero.
 */
export function growthSincePercent(row: SameMonthRow): string {
  return fmtSignedPct(row.growthSincePct);
}

/** Header for the annualised growth column (#236 chunk 13). */
export const ANNUALISED_GROWTH_LABEL = "Growth per year";

/**
 * "+8.2%": compound growth per year to the compared month (`annualisedGrowth`),
 * to one decimal. "—" where there is no meaningful rate (net worth zero or
 * negative at either end).
 */
export function annualisedGrowthPercent(row: SameMonthRow, anchorYm: string): string {
  return fmtSignedPct(annualisedGrowth(row, anchorYm));
}

/**
 * Hover/focus text for one year's column: the month and its net worth, then
 * growth from it to the compared month (the anchor row says it is the one
 * being compared). The month in progress reads "December 2026 so far" (#236
 * chunk 7).
 */
export function sameMonthPointDetail(row: SameMonthRow, anchorYm: string, currentYm?: string): PointDetail {
  const inProgress = currentYm !== undefined && isMonthInProgress(row.ym, currentYm);
  const title = `${soFar(monthLabel(row.ym), inProgress)} · ${fmt(row.net)}`;
  if (row.ym === anchorYm) return { title, detail: "The month being compared" };
  return {
    title,
    detail: `${growthSinceAmount(row)} (${growthSincePercent(row)}) by ${monthLabel(anchorYm)}`,
  };
}

/**
 * One sentence on what the chart compares. When the chosen month hasn't
 * happened yet in the latest year, it says so and names the year used instead
 * (story 14), so the shift is never silent. The month in progress reads
 * "December 2026 so far" (#236 story 21).
 */
export function sameMonthSummary(comparison: SameMonthComparison, latestYm: string, currentYm?: string): string {
  const prior = comparison.rows.length - 1;
  const against =
    prior === 0 ? "No earlier year to compare yet." : `Compared with the same month in ${prior} earlier year${prior === 1 ? "" : "s"}.`;
  const anchor = monthLabel(comparison.anchorYm);
  const fallback =
    comparison.anchorYm.slice(0, 4) < latestYm.slice(0, 4)
      ? ` ${anchor.split(" ")[0]} ${latestYm.slice(0, 4)} isn't recorded yet, so this uses ${anchor}.`
      : "";
  const inProgress = currentYm !== undefined && isMonthInProgress(comparison.anchorYm, currentYm);
  return `${soFar(anchor, inProgress)}: ${fmt(comparison.rows[0].net)}. ${against}${fallback}`;
}

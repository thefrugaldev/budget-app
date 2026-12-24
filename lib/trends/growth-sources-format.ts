import { fmt, fmtSigned, formatMonthSpan, monthLabel, monthShortYear } from "@/lib/budget";
import type { PointDetail } from "@/types/charts";
import type { GrowthPeriod, GrowthSource } from "@/types/trends";

/**
 * Words for the growth-sources chart (#216 C4, C5; stories 16, 17): period
 * names for the axis, table, tooltips and summary, and the split in text.
 * Every amount is signed (`fmtSigned`), so a gain or a loss reads in words,
 * never color alone. Pure.
 */

export const SAVED_LABEL = "What you saved";
export const MARKET_LABEL = "Market and other growth";
export const CHANGE_LABEL = "Net worth change";

/** Whether a yearly period covers all twelve months of its year. */
const isFullYear = (s: GrowthSource) => s.fromYm.endsWith("-01") && s.toYm.endsWith("-12");

/** Short axis label: "2026", "Jun 2026", or the last month of a rolling 12. */
export function growthPeriodLabel(source: GrowthSource, period: GrowthPeriod): string {
  return period === "yearly" ? source.key : monthShortYear(source.toYm);
}

/**
 * The period's full name: "2025"; a partial year as its months ("Jan–Nov
 * 2026"); "June 2026"; or "12 months to June 2026".
 */
export function growthPeriodName(source: GrowthSource, period: GrowthPeriod): string {
  if (period === "monthly") return monthLabel(source.toYm);
  if (period === "rolling12") return `12 months to ${monthLabel(source.toYm)}`;
  return isFullYear(source) ? source.key : formatMonthSpan(source.fromYm, source.toYm);
}

/** "Net worth up $8,000" / "Net worth down $1,500" / "No change in net worth". */
function changeWords(change: number): string {
  if (change === 0) return "No change in net worth";
  return `Net worth ${change > 0 ? "up" : "down"} ${fmt(Math.abs(change))}`;
}

/** Hover/focus text for one column: the period, then the change and its two halves. */
export function growthSourceDetail(source: GrowthSource, period: GrowthPeriod): PointDetail {
  return {
    title: growthPeriodName(source, period),
    detail: [
      changeWords(source.change),
      `${SAVED_LABEL} ${fmtSigned(source.saved)}`,
      `${MARKET_LABEL} ${fmtSigned(source.market)}`,
    ].join("\n"),
  };
}

/**
 * One sentence on the latest period: "2026: net worth up $80,000, of which
 * +$60,000 you saved and +$20,000 market and other growth." Empty when there
 * are no periods.
 */
export function growthSourcesSummary(sources: GrowthSource[], period: GrowthPeriod): string {
  const latest = sources.at(-1);
  if (!latest) return "";
  const name = growthPeriodName(latest, period);
  const change = changeWords(latest.change);
  return (
    `${name}: ${change.charAt(0).toLowerCase()}${change.slice(1)}, of which ` +
    `${fmtSigned(latest.saved)} you saved and ${fmtSigned(latest.market)} market and other growth.`
  );
}

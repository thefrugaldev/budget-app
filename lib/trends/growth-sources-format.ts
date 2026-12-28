import { fmt, fmtSigned, formatMonthSpan, monthLabel, monthShortYear } from "@/lib/budget";
import type { PointDetail } from "@/types/charts";
import type { GrowthPeriod, GrowthSource, TrendsRange } from "@/types/trends";

import { isMonthInProgress, soFar } from "./in-progress";
import { rangeSpanWords } from "./range";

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

/**
 * The period's name, with "so far" when it runs into the month in progress
 * (#236 chunk 7): "2026 so far", "December 2026 so far", "12 months to
 * December 2026 so far". Without `currentYm`, the plain name.
 */
export function growthPeriodNameSoFar(source: GrowthSource, period: GrowthPeriod, currentYm?: string): string {
  const name = growthPeriodName(source, period);
  return currentYm ? soFar(name, isMonthInProgress(source.toYm, currentYm)) : name;
}

/** "Net worth up $8,000" / "Net worth down $1,500" / "No change in net worth". */
function changeWords(change: number): string {
  if (change === 0) return "No change in net worth";
  return `Net worth ${change > 0 ? "up" : "down"} ${fmt(Math.abs(change))}`;
}

/** Hover/focus text for one column: the period, then the change and its two halves. */
export function growthSourceDetail(source: GrowthSource, period: GrowthPeriod, currentYm?: string): PointDetail {
  return {
    title: growthPeriodNameSoFar(source, period, currentYm),
    detail: [
      changeWords(source.change),
      `${SAVED_LABEL} ${fmtSigned(source.saved)}`,
      `${MARKET_LABEL} ${fmtSigned(source.market)}`,
    ].join("\n"),
  };
}

/** "net worth up $8,000, of which +$6,000 you saved and +$2,000 market and other growth". */
function splitWords(source: Pick<GrowthSource, "change" | "saved" | "market">): string {
  const change = changeWords(source.change);
  return (
    `${change.charAt(0).toLowerCase()}${change.slice(1)}, of which ` +
    `${fmtSigned(source.saved)} you saved and ${fmtSigned(source.market)} market and other growth`
  );
}

/**
 * The summary over the periods drawn, oldest first. Always the latest period:
 * "2026: net worth up $80,000, of which +$60,000 you saved and +$20,000 market
 * and other growth." With more than one period drawn (#236 chunk 6), a second
 * sentence covers the window the Range chose:
 *
 *   - Monthly adds the months' total: "Over the last 3 years: net worth up …"
 *     ("Since January 2020: …" for All).
 *   - Rolling 12 adds the first period drawn, where the window starts: "12
 *     months to December 2023: net worth up …". The periods overlap, so they
 *     aren't summed.
 *   - Yearly takes no range and stays one sentence.
 *
 * The latest period says "so far" when it runs into the month in progress
 * (`currentYm`, #236 chunk 7). Empty when there are no periods. Pure.
 */
export function growthSourcesSummary(
  sources: GrowthSource[],
  period: GrowthPeriod,
  range: TrendsRange = "all",
  currentYm?: string,
): string {
  const first = sources[0];
  const latest = sources.at(-1);
  if (!first || !latest) return "";
  const head = `${growthPeriodNameSoFar(latest, period, currentYm)}: ${splitWords(latest)}.`;
  if (sources.length < 2 || period === "yearly") return head;

  if (period === "rolling12") return `${head} ${growthPeriodName(first, period)}: ${splitWords(first)}.`;

  const total = sources.reduce(
    (sum, s) => ({ change: sum.change + s.change, saved: sum.saved + s.saved, market: sum.market + s.market }),
    { change: 0, saved: 0, market: 0 },
  );
  const span = rangeSpanWords(range);
  const lead = span ? `${span.charAt(0).toUpperCase()}${span.slice(1)}` : `Since ${monthLabel(first.fromYm)}`;
  return `${head} ${lead}: ${splitWords(total)}.`;
}

import { fmt, fmtSignedPct, monthLabel, shiftMonth } from "@/lib/budget";
import { direction } from "@/lib/charts/columns";
import type { NetWorthPoint } from "@/types/net-worth";
import type { NetWorthChange, TrendsRange } from "@/types/trends";

import { isMonthInProgress } from "./in-progress";
import { rangeSpanWords } from "./range";

/**
 * One sentence on net worth over the window drawn (C1; #236 story 15): "From
 * $1,016,696 in December 2023 to $1,414,445 in December 2026, up $397,749
 * (+39.1%) over the last 3 years." The percentage is left out when the start
 * isn't positive, where it would mislead. `window` is oldest first. Pure.
 */
export function netWorthRangeSummary(window: NetWorthPoint[], range: TrendsRange): string {
  const first = window[0];
  const last = window.at(-1);
  if (!first || !last) return "";
  if (window.length === 1) return `${fmt(last.net)} in ${monthLabel(last.ym)}.`;

  const change = last.net - first.net;
  const pct = first.net > 0 ? ` (${fmtSignedPct(change / first.net)})` : "";
  const moved = Math.round(change) === 0 ? "no change" : `${change > 0 ? "up" : "down"} ${fmt(Math.abs(change))}${pct}`;
  const span = rangeSpanWords(range);
  return (
    `From ${fmt(first.net)} in ${monthLabel(first.ym)} to ${fmt(last.net)} in ${monthLabel(last.ym)}, ` +
    `${moved}${span ? ` ${span}` : ""}.`
  );
}

const months = (n: number, word: string) => `${n} ${word} month${n === 1 ? "" : "s"}`;

/**
 * One sentence on the monthly changes drawn (C2; #236 chunk 6), oldest first:
 * "22 up months and 14 down months over the last 3 years." For All the span
 * is the month the history starts, before the first change: "… since May
 * 2019." The month in progress (`currentYm`, #236 chunk 7) isn't counted, since
 * a part-month isn't yet up or down, and the sentence says so: "… over the
 * last 3 years, not counting December 2026 so far." Empty when there are no
 * changes. Pure.
 */
export function monthlyChangeSummary(
  changes: NetWorthChange[],
  range: TrendsRange,
  currentYm?: string,
): string {
  const first = changes[0];
  if (!first) return "";
  const inProgress = currentYm ? changes.find((c) => isMonthInProgress(c.ym, currentYm)) : undefined;
  const counted = changes.filter((c) => c !== inProgress);
  const up = counted.filter((c) => direction(c.change) === "up").length;
  const down = counted.filter((c) => direction(c.change) === "down").length;
  const span = rangeSpanWords(range) ?? `since ${monthLabel(shiftMonth(first.ym, -1))}`;
  const left = inProgress ? `, not counting ${monthLabel(inProgress.ym)} so far` : "";
  return `${months(up, "up")} and ${months(down, "down")} ${span}${left}.`;
}

import { fmt, fmtSignedPct, monthLabel } from "@/lib/budget";
import type { NetWorthPoint } from "@/types/net-worth";
import type { TrendsRange } from "@/types/trends";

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

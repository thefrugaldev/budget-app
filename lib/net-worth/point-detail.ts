import { fmt, fmtSignedPct, monthLabel, monthLabelShort } from "@/lib/budget";
import type { PointDetail } from "@/types/charts";
import type { NetWorthPoint } from "@/types/net-worth";

import { soFar } from "@/lib/trends/in-progress";

/**
 * What one month of a net-worth line says on hover or focus: the month and its
 * net worth, then the change from the month before as a signed amount and
 * percentage (lifted from the Net worth trajectory so Trends C1 says the same
 * thing, #216 chunk 8).
 *
 * The sign carries the direction in text, so the tone is an enhancement, not
 * the only cue: up reads good, down reads bad, flat stays muted. The percentage
 * is left off when the prior month isn't positive (it would be meaningless),
 * and is shown to one decimal so a small change reads "−0.1%", never "−0%".
 * A month still in progress is titled "December 2026 so far" (#236 chunk 7).
 * Pure.
 */
export function netWorthPointDetail(
  point: NetWorthPoint,
  prev: NetWorthPoint | undefined,
  inProgress = false,
): PointDetail {
  const title = `${soFar(monthLabel(point.ym), inProgress)} · ${fmt(point.net)}`;
  if (!prev) return { title, detail: "First recorded month" };
  const mom = point.net - prev.net;
  const sign = mom >= 0 ? "+" : "−";
  const pct = prev.net > 0 ? ` (${fmtSignedPct(mom / prev.net)})` : "";
  const tone =
    mom > 0 ? "text-signal-good-foreground" : mom < 0 ? "text-signal-bad-foreground" : undefined;
  return {
    title,
    detail: `${sign}${fmt(Math.abs(mom))}${pct} vs ${monthLabelShort(prev.ym)}`,
    detailClassName: tone,
  };
}

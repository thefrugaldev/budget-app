import { fmt, fmtSigned, monthLabel, monthLabelShort } from "@/lib/budget";
import type { PointDetail } from "@/types/charts";
import type { AccountHistory } from "@/types/net-worth";

/**
 * What month `i` of the By account chart says on hover or focus (#263, story
 * 15): the month, then one line per account with a value there, highest
 * first. Each line gives the balance and how it got there:
 *
 * - recorded that month: the change from the account's previous recorded
 *   month ("+$1,200 vs Nov"), or "first record";
 * - not recorded: "carried from Nov", since the value is the last check-in's.
 *
 * The change is a signed amount in text, so direction never rests on colour.
 * A liability's line is the amount owed, so paying it down reads as a minus.
 * Pure.
 */
export function accountPointDetail(
  history: AccountHistory,
  labels: ReadonlyMap<string, string>,
  i: number,
): PointDetail {
  const title = monthLabel(history.yms[i]);
  const rows = history.lines
    .flatMap((line) => {
      const value = line.values[i];
      if (value === null || value === undefined) return [];
      const label = labels.get(line.accountId) ?? line.accountId;
      const prev = previousRecorded(line.values, line.recorded, i);
      const how = !line.recorded[i]
        ? prev === null
          ? "carried forward"
          : `carried from ${monthLabelShort(history.yms[prev])}`
        : prev === null
          ? "first record"
          : `${fmtSigned(value - (line.values[prev] as number))} vs ${monthLabelShort(history.yms[prev])}`;
      return [{ value, text: `${label} ${fmt(value)}, ${how}` }];
    })
    .sort((a, b) => b.value - a.value);
  return { title, detail: rows.length > 0 ? rows.map((r) => r.text).join("\n") : "No data" };
}

/** The last slot before `i` where the account was recorded, or null. */
function previousRecorded(values: (number | null)[], recorded: boolean[], i: number): number | null {
  for (let j = i - 1; j >= 0; j--) {
    if (recorded[j] && values[j] !== null) return j;
  }
  return null;
}

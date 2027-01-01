// Reused from the budget range module rather than re-implemented — these are
// generic "YYYY-MM" key helpers, and lib/budget/range takes no net-worth
// dependency, so there's no cycle (same cross-module-pure-helper pattern as
// lib/budget/aggregate importing lib/income/cadence).
import { monthEndDate, monthsInRange } from "@/lib/budget/range";
import type { Snapshot } from "@/types/net-worth";

/**
 * The **carry-forward** walk behind every recorded history (ADR 0003): for each
 * month from the first snapshot through the last, each account's value is its
 * latest snapshot dated on or before that month's end, so a skipped check-in
 * reuses the previous value instead of cratering the line. An account is absent
 * from a month before its first snapshot.
 *
 * `recorded` says the account had a snapshot dated within that month, rather
 * than carrying an earlier one forward (#263: the per-account chart marks only
 * real check-ins). Values are snapshot magnitudes; callers apply signs.
 *
 * Shared by `monthlyNetWorthSeries` and `accountHistorySeries`, so there is one
 * implementation of carry-forward. Pure; defined over snapshots only (it never
 * reads `closedAt`).
 */
export function carryForwardByMonth(
  snapshots: Snapshot[],
): { ym: string; accounts: Map<string, { value: number; recorded: boolean }> }[] {
  if (snapshots.length === 0) return [];

  // Group snapshots per account, each list sorted ascending by date once.
  const byAccount = new Map<string, Snapshot[]>();
  let minDate = snapshots[0].date;
  let maxDate = snapshots[0].date;
  for (const s of snapshots) {
    let list = byAccount.get(s.accountId);
    if (!list) byAccount.set(s.accountId, (list = []));
    list.push(s);
    if (s.date < minDate) minDate = s.date;
    if (s.date > maxDate) maxDate = s.date;
  }
  for (const list of byAccount.values()) {
    list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  // Monthly cutoffs ascend, so each account's walk advances monotonically: a
  // per-account cursor into its sorted snapshots (never rewound) plus the value
  // it currently carries. O((months + snapshots) · accounts) overall, rather
  // than restarting each account's walk from the head every month.
  const cursor = new Map<string, number>();
  const carried = new Map<string, number>();

  const months: { ym: string; accounts: Map<string, { value: number; recorded: boolean }> }[] = [];
  for (const ym of monthsInRange(minDate.slice(0, 7), maxDate.slice(0, 7))) {
    const cutoff = monthEndDate(ym);
    const accounts = new Map<string, { value: number; recorded: boolean }>();
    for (const [accountId, list] of byAccount) {
      let i = cursor.get(accountId) ?? 0;
      let recorded = false;
      while (i < list.length && list[i].date <= cutoff) {
        carried.set(accountId, list[i].value);
        recorded = true;
        i++;
      }
      cursor.set(accountId, i);

      const value = carried.get(accountId);
      if (value !== undefined) accounts.set(accountId, { value, recorded });
    }
    months.push({ ym, accounts });
  }
  return months;
}

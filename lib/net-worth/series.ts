import type { Account, NetWorthPoint, Snapshot } from "@/types/net-worth";

import { carryForwardByMonth } from "./carry-forward";
import { isNestEggAccount, signedContribution } from "./valuation";

/**
 * The recorded net-worth history as a dense monthly series. For every month
 * from the first recorded snapshot through the last, net worth is the signed sum
 * over accounts of each account's latest snapshot dated on or before that
 * month's end — **carry-forward** (ADR 0003, `carryForwardByMonth`): a month
 * with no fresh snapshot for an account reuses that account's most recent
 * prior snapshot, so a skipped update doesn't crater the line (story 10). The series is *recorded* history
 * only: it spans the recorded snapshots and never extrapolates toward today —
 * the live headline (current prices) is the separate, always-current figure
 * (story 11). Snapshot `value` is a magnitude; the owning account's `class`
 * supplies the sign.
 *
 * **History is defined purely over snapshots — this function does not read
 * `closedAt`** (unlike `netWorthHeadlineForBasis` / {@link nestEgg}, which drop
 * closed accounts from the *live* view). That is deliberate and ADR-faithful:
 * "the chart plots recorded snapshots, never reconstructions." A closed
 * account's history therefore stays in the series (story 16), and it stops
 * contributing only because closing records a final `value: 0` snapshot. That
 * closing-zero-snapshot is a **write-path invariant owned by chunk 2's
 * repository layer**, not something this function can enforce: absent it, a
 * closed account would carry its last value forward. The two tests
 * "…zeroes it out from its closing snapshot" and "…without a closing snapshot,
 * carries forward" pin both sides of that contract.
 */
export function monthlyNetWorthSeries(
  accounts: Account[],
  snapshots: Snapshot[],
): NetWorthPoint[] {
  const classOf = new Map(accounts.map((a) => [a.id, a.class]));
  return carryForwardByMonth(snapshots).map(({ ym, accounts: carried }) => {
    let net = 0;
    for (const [accountId, { value }] of carried) {
      const accountClass = classOf.get(accountId);
      if (!accountClass) continue; // snapshot for an unknown account — ignore defensively
      net += signedContribution(accountClass, value);
    }
    return { ym, net };
  });
}

/**
 * The recorded **nest-egg** history as a dense monthly series (#110 chunk 5,
 * story 17): the net-worth series restricted to nest-egg-eligible accounts (cash
 * + investment assets, {@link isNestEggAccount}), so the FIRE projection chart's
 * recorded segment plots the same subset the live nest egg values. Filtering
 * lives here beside the net-worth series math rather than in the page, so the
 * two histories share one carry-forward implementation.
 *
 * Like {@link monthlyNetWorthSeries}, this is defined purely over snapshots and
 * does **not** drop closed accounts: a closed cash/investment account keeps its
 * recorded history and stops contributing only via its closing `value: 0`
 * snapshot — the same ADR-faithful invariant. All eligible accounts are assets,
 * so every point is non-negative.
 */
export function nestEggHistorySeries(
  accounts: Account[],
  snapshots: Snapshot[],
): NetWorthPoint[] {
  // Both filters are load-bearing, not just belt-and-suspenders: `monthlyNet-
  // WorthSeries` derives the series' month *range* from the snapshots it's given
  // (and drops any whose account isn't in its class map). Passing only eligible
  // accounts would still zero out property/liability contributions, but their
  // snapshots would stretch the range and prepend spurious $0 months before the
  // first nest-egg check-in — so the snapshot filter bounds the range too.
  const eligible = accounts.filter(isNestEggAccount);
  const eligibleIds = new Set(eligible.map((a) => a.id));
  const eligibleSnapshots = snapshots.filter((s) => eligibleIds.has(s.accountId));
  return monthlyNetWorthSeries(eligible, eligibleSnapshots);
}

/**
 * The most recent snapshot date per account — the "last updated" each account
 * card shows (#109 chunk 6, story 14). A snapshot is recorded only by a check-in
 * (or a close), so an account created but never checked in is simply absent from
 * the map, and the card reads "not recorded yet". Pure over the snapshot list.
 */
export function latestSnapshotDates(snapshots: Snapshot[]): Map<string, string> {
  const latest = new Map<string, string>();
  for (const s of snapshots) {
    const current = latest.get(s.accountId);
    if (current === undefined || s.date > current) latest.set(s.accountId, s.date);
  }
  return latest;
}

// Reused from the budget range module rather than re-implemented — these are
// generic "YYYY-MM" key helpers, and lib/budget/range takes no net-worth
// dependency, so there's no cycle (same cross-module-pure-helper pattern as
// lib/budget/aggregate importing lib/income/cadence).
import { monthEndDate, monthsInRange } from "@/lib/budget/range";
import type { Account, NetWorthPoint, NetWorthTotal, Snapshot } from "@/types/net-worth";

import { isNestEggAccount, signedContribution } from "./valuation";

/**
 * The recorded net-worth history as a dense monthly series. For every month
 * in the history, net worth is the signed sum over accounts of each account's
 * latest snapshot dated on or before that month's end — **carry-forward**
 * (ADR 0003): a month with no fresh snapshot for an account reuses that
 * account's most recent prior snapshot, so a skipped update doesn't crater the
 * line (story 10). The series is *recorded* history only: it never extrapolates
 * toward today — the live headline (current prices) is the separate,
 * always-current figure (story 11). Snapshot `value` is a magnitude; the owning
 * account's `class` supplies the sign.
 *
 * **Imported net-worth totals (#216, ADR 0003 addendum).** Before the first
 * *check-in* there are no per-account asset snapshots to sum — only the
 * archive's imported liability snapshots — so the month-level `totals` from the
 * archive's net-worth export fill that history instead. The boundary is the
 * month of the earliest non-imported snapshot (the first check-in), not the
 * earliest snapshot of any kind, so imported liability history can't outrank a
 * whole-household total. Before that month an imported total wins (a gap
 * between totals carries the previous total forward, the same carry-forward
 * idea); from that month on recorded snapshots always win and totals are
 * ignored (story 9). With no check-ins yet, totals apply wherever they exist.
 * A pre-check-in month with no total at or before it falls back to its
 * snapshot sum, exactly as before totals existed. The series spans the union
 * of the snapshot months and the usable total months.
 *
 * **History is defined purely over snapshots — this function does not read
 * `closedAt`** (unlike {@link netWorthHeadline} / {@link nestEgg}, which drop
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
  totals: NetWorthTotal[] = [],
): NetWorthPoint[] {
  // First check-in month: the earliest snapshot that didn't come from the archive.
  let checkInStart: string | undefined;
  for (const s of snapshots) {
    if (s.imported) continue;
    const ym = s.date.slice(0, 7);
    if (checkInStart === undefined || ym < checkInStart) checkInStart = ym;
  }
  const beforeCheckIns = (ym: string) => checkInStart === undefined || ym < checkInStart;
  const totalByMonth = new Map(
    totals.filter((t) => beforeCheckIns(t.ym)).map((t) => [t.ym, t.net]),
  );

  if (snapshots.length === 0 && totalByMonth.size === 0) return [];

  const classOf = new Map(accounts.map((a) => [a.id, a.class]));

  // Group snapshots per account, each list sorted ascending by date once, and
  // span the union of snapshot months and usable total months.
  const byAccount = new Map<string, Snapshot[]>();
  let startYm: string | undefined;
  let endYm: string | undefined;
  const widen = (ym: string) => {
    if (startYm === undefined || ym < startYm) startYm = ym;
    if (endYm === undefined || ym > endYm) endYm = ym;
  };
  for (const s of snapshots) {
    let list = byAccount.get(s.accountId);
    if (!list) byAccount.set(s.accountId, (list = []));
    list.push(s);
    widen(s.date.slice(0, 7));
  }
  for (const ym of totalByMonth.keys()) widen(ym);
  for (const list of byAccount.values()) {
    list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  // Monthly cutoffs ascend, so each account's walk advances monotonically: a
  // per-account cursor into its sorted snapshots (never rewound) plus the signed
  // value it currently carries. O((months + snapshots) · accounts) overall,
  // rather than restarting each account's walk from the head every month.
  const cursor = new Map<string, number>();
  const carried = new Map<string, number>();
  let carriedTotal: number | undefined;

  const points: NetWorthPoint[] = [];
  for (const ym of monthsInRange(startYm!, endYm!)) {
    const cutoff = monthEndDate(ym);
    let net = 0;
    for (const [accountId, list] of byAccount) {
      const accountClass = classOf.get(accountId);
      if (!accountClass) continue; // snapshot for an unknown account — ignore defensively

      let i = cursor.get(accountId) ?? 0;
      while (i < list.length && list[i].date <= cutoff) {
        carried.set(accountId, signedContribution(accountClass, list[i].value));
        i++;
      }
      cursor.set(accountId, i);

      const contribution = carried.get(accountId);
      if (contribution !== undefined) net += contribution; // undefined = before its first snapshot
    }
    if (beforeCheckIns(ym)) {
      const total = totalByMonth.get(ym);
      if (total !== undefined) carriedTotal = total;
      if (carriedTotal !== undefined) net = carriedTotal;
    }
    points.push({ ym, net });
  }
  return points;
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
 * so every point is non-negative. Imported net-worth totals (#216) are never
 * passed in: a total mixes property and liabilities into one figure, so it can't
 * stand in for the nest egg (story 11).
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

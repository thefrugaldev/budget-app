import type { Account, AccountHistory, Snapshot } from "@/types/net-worth";

import { carryForwardByMonth } from "./carry-forward";

/**
 * Each account's recorded balance over time, for the per-account chart on the
 * Net worth page (#263). Built on the same carry-forward walk as
 * `monthlyNetWorthSeries`, so the signed lines sum to that series month by
 * month and the two charts never disagree.
 *
 * - **A line starts at the account's first snapshot** (story 13): earlier
 *   months are `null`, not zero, so an account never appears to jump from
 *   nothing.
 * - **A closed account's line ends at its closing** (story 14): it runs
 *   through the month of `closedAt`, which holds the closing `value: 0`
 *   snapshot (ADR 0003's write-path invariant), and is `null` after it.
 * - **Values stay magnitudes.** A liability reads as the amount owed; the
 *   chart names it as owed rather than signing it.
 *
 * Snapshots for accounts not in `accounts` are ignored, and don't stretch the
 * month range. Accounts with no snapshot get no line. Pure; no I/O.
 */
export function accountHistorySeries(accounts: Account[], snapshots: Snapshot[]): AccountHistory {
  const known = new Set(accounts.map((a) => a.id));
  const months = carryForwardByMonth(snapshots.filter((s) => known.has(s.accountId)));
  const withHistory = new Set(snapshots.filter((s) => known.has(s.accountId)).map((s) => s.accountId));

  const lines = accounts
    .filter((a) => withHistory.has(a.id))
    .map((account) => {
      const closedYm = account.closedAt?.slice(0, 7);
      const values: (number | null)[] = [];
      const recorded: boolean[] = [];
      for (const { ym, accounts: carried } of months) {
        const month = closedYm !== undefined && ym > closedYm ? undefined : carried.get(account.id);
        values.push(month?.value ?? null);
        recorded.push(month?.recorded ?? false);
      }
      return { accountId: account.id, values, recorded };
    });

  return { yms: months.map((m) => m.ym), lines };
}

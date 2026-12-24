import { monthLabel } from "@/lib/budget";
import { monthlyNetWorthSeries } from "@/lib/net-worth/series";
import type { Account, Snapshot } from "@/types/net-worth";
import type { LiabilitiesMode, TrendsNetWorthSeries } from "@/types/trends";

/**
 * Which net worth the Trends net-worth charts draw (#216 chunk 10, story 31).
 *
 * Liabilities only enter the recorded history at the first check-in: the
 * imported history before it is a single assets total that never subtracted
 * them. Subtracting them from that month on puts a step into the line that is a
 * change of definition, not a real loss. Trends therefore defaults to assets
 * only, which keeps every month on one footing (and matches the household's
 * old Sheet), and can include them to match the Net worth page. Pure; no I/O.
 */

/**
 * Both series, built by the same `monthlyNetWorthSeries` the Net worth page
 * uses. Every snapshot still sets the span of months, so the two series cover
 * exactly the same months; the assets-only one simply skips liability accounts.
 */
export function trendsNetWorthSeries(accounts: Account[], snapshots: Snapshot[]): TrendsNetWorthSeries {
  const liabilityIds = new Set(accounts.filter((a) => a.class === "liability").map((a) => a.id));
  const firstLiabilityDate = snapshots
    .filter((s) => liabilityIds.has(s.accountId))
    .reduce<string | null>((min, s) => (min === null || s.date < min ? s.date : min), null);
  return {
    exclude: monthlyNetWorthSeries(
      accounts.filter((a) => a.class !== "liability"),
      snapshots,
    ),
    include: monthlyNetWorthSeries(accounts, snapshots),
    liabilitiesFromYm: firstLiabilityDate?.slice(0, 7) ?? null,
  };
}

/** The series for a mode. */
export function seriesForMode(series: TrendsNetWorthSeries, mode: LiabilitiesMode) {
  return mode === "include" ? series.include : series.exclude;
}

/** One line under the switch saying what the charts show and why (story 31). */
export function liabilitiesNote(mode: LiabilitiesMode, liabilitiesFromYm: string): string {
  const from = monthLabel(liabilitiesFromYm);
  return mode === "exclude"
    ? `Assets only. Liabilities were first recorded in ${from}, so leaving them out keeps every month on the same footing.`
    : `Assets minus liabilities, as on the Net worth page. Liabilities start in ${from}, so the line steps down there.`;
}

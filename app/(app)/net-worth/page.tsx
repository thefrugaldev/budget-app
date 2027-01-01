import type { Metadata } from "next";
import { cookies } from "next/headers";

import { AddAccountButton } from "@/components/net-worth/AddAccountButton";
import { CheckInButton } from "@/components/net-worth/CheckInButton";
import { NetWorthAccounts } from "@/components/net-worth/NetWorthAccounts";
import { NetWorthBasisControl } from "@/components/net-worth/NetWorthBasisControl";
import { NetWorthBasisProvider } from "@/components/net-worth/NetWorthBasisProvider";
import { NetWorthByAccount } from "@/components/net-worth/NetWorthByAccount";
import { NetWorthEmptyState } from "@/components/net-worth/NetWorthEmptyState";
import { NetWorthHero } from "@/components/net-worth/NetWorthHero";
import { NetWorthTrajectory } from "@/components/net-worth/NetWorthTrajectory";
import { PriceStalenessNotice } from "@/components/net-worth/PriceStalenessNotice";
import { isCountedInBasis, netWorthBasisSeries, netWorthHeadlineForBasis } from "@/lib/net-worth/basis";
import { NET_WORTH_BASIS_COOKIE, parseNetWorthBasis } from "@/lib/net-worth/basis-preference";
import { tickersNeedingQuotes } from "@/lib/net-worth/check-in";
import { DEFAULT_QUOTE_TTL_MS, getQuotesWithAsOf } from "@/lib/net-worth/price/get-quotes";
import { pricingStatus } from "@/lib/net-worth/pricing-status";
import { latestSnapshotDates } from "@/lib/net-worth/series";
import { groupAccountsByInstitution } from "@/lib/net-worth/group-by-institution";
import { listAccounts, listInstitutions } from "@/lib/repositories/accounts";
import { listSnapshots } from "@/lib/repositories/snapshots";
import { parseViewPreference, VIEW_COOKIE } from "@/lib/view";
import type { NetWorthSection, PriceLookup } from "@/types/net-worth";

export const metadata: Metadata = {
  title: "Net worth",
};

export default async function NetWorthPage() {
  const [accounts, snapshots, institutions] = await Promise.all([
    listAccounts(),
    listSnapshots(),
    listInstitutions(),
  ]);

  // Nothing set up yet — walk the user into their first account (story 17). The
  // Add button is role-gated (absent for viewers, who just read the copy).
  if (accounts.length === 0) {
    return (
      <div className="mx-auto w-full max-w-5xl px-6 py-10 pb-[calc(9rem+env(safe-area-inset-bottom))] md:pb-28">
        <NetWorthEmptyState action={<AddAccountButton institutions={institutions} variant="cta" />} />
      </div>
    );
  }

  // Closed accounts leave the live view (headline + cards) but keep their
  // history for the trajectory chart (chunk 9) — so the page reads open only.
  const openAccounts = accounts.filter((a) => !a.closedAt);

  // Resolve live prices once (cached, refreshed only when stale) and share the
  // lookup across the headline, per-card values, and subtotals so they agree.
  const tickers = tickersNeedingQuotes(openAccounts);
  const { prices, asOf } = await getQuotesWithAsOf(tickers);
  const priceFor: PriceLookup = (ticker) => prices.get(ticker);
  // Plain lookup for the client edit sheet's per-holding values (Map → Record).
  const priceByTicker = Object.fromEntries(prices);
  const status = pricingStatus({
    neededTickers: tickers,
    prices,
    asOf,
    now: new Date().toISOString(),
    ttlMs: DEFAULT_QUOTE_TTL_MS,
  });

  // The live headline on both net worth bases (#257), so the hero switches with
  // the toggle and no round trip. The subtotals are the same on both.
  const headlines = {
    liquid: netWorthHeadlineForBasis(openAccounts, priceFor, "liquid"),
    "including-home": netWorthHeadlineForBasis(openAccounts, priceFor, "including-home"),
  };
  const headline = headlines["including-home"];
  const lastUpdated = latestSnapshotDates(snapshots);
  const lastCheckIn = [...lastUpdated.values()].reduce<string | null>((a, d) => (a === null || d > a ? d : a), null);
  // Recorded history on both bases for the trajectory chart (story 9). Built
  // over *all* accounts, not just open ones: a closed account's snapshots stay
  // in the series (its closing $0 keeps it flat rather than dropping it), so
  // history never silently rewrites itself (ADR 0003; story 16).
  const basisSeries = netWorthBasisSeries(accounts, snapshots);
  const showBasisControl =
    basisSeries.homeFromYm !== null || openAccounts.some((a) => !isCountedInBasis(a, "liquid"));
  // An account with any snapshot has history — it can be closed but not deleted,
  // and its class is locked. Drives the edit sheet's affordances.
  const accountsWithHistory = new Set(snapshots.map((s) => s.accountId));

  // Group each class's open accounts by institution (#195). The helper is
  // section-agnostic and doesn't drop closed accounts, so we hand it the same
  // open-only, single-class lists the headline sums — keeping each section's
  // institution subtotals reconciled with the headline figure. Assets and
  // liabilities stay separate sections (grouping is presentational; the math is
  // unchanged); the "No institution" group sorts last within each.
  const sections: NetWorthSection[] = [
    {
      key: "asset",
      label: "Assets",
      isLiability: false,
      total: headline.assets,
      groups: groupAccountsByInstitution(
        openAccounts.filter((account) => account.class === "asset"),
        priceFor,
      ),
    },
    {
      key: "liability",
      label: "Liabilities",
      isLiability: true,
      total: headline.liabilities,
      groups: groupAccountsByInstitution(
        openAccounts.filter((account) => account.class === "liability"),
        priceFor,
      ),
    },
  ].filter((section) => section.groups.length > 0);

  // Read the persisted card/list choice server-side so the accounts region is
  // painted in the chosen view from the first frame — no flash-then-switch
  // (#203, story 3). The route is already dynamic (live prices), so opting into
  // this request-time read costs nothing.
  const cookieStore = await cookies();
  const initialView = parseViewPreference(cookieStore.get(VIEW_COOKIE)?.value);
  // The remembered basis, shared with Trends (#257, story 6), read here so the
  // first paint is already on it.
  const initialBasis = parseNetWorthBasis(cookieStore.get(NET_WORTH_BASIS_COOKIE)?.value);

  return (
    <NetWorthBasisProvider series={basisSeries} initialBasis={initialBasis}>
      <div className="mx-auto w-full max-w-5xl px-6 py-10 pb-[calc(9rem+env(safe-area-inset-bottom))] md:pb-28">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <NetWorthHero headlines={headlines} />
          <div className="flex items-center gap-2">
            {openAccounts.length > 0 && (
              <CheckInButton accounts={openAccounts} prices={priceByTicker} />
            )}
            <AddAccountButton institutions={institutions} />
          </div>
        </div>
        {/* With no home or debt, both bases are the same figure, so it's left
            out, and the hero keeps its usual gap. */}
        {showBasisControl ? (
          <div className="mt-4 mb-8">
            <NetWorthBasisControl />
          </div>
        ) : (
          <div className="mb-8" />
        )}
        <PriceStalenessNotice status={status} />

        {/* Recorded history — omitted until the first check-in exists, so a fresh
            setup isn't fronted by an empty chart (the check-in button is the cue). */}
        {snapshots.length > 0 && (
          <div className="mb-8">
            <NetWorthTrajectory lastCheckIn={lastCheckIn} />
          </div>
        )}

        {/* Each account's recorded balance (#263). All accounts, closed ones
            included, with just the snapshot fields the history reads. */}
        {snapshots.length > 0 && (
          <div className="mb-8">
            <NetWorthByAccount
              accounts={accounts}
              snapshots={snapshots.map(({ accountId, date, value }) => ({ accountId, date, value }))}
            />
          </div>
        )}

        <NetWorthAccounts
          sections={sections}
          prices={priceByTicker}
          institutions={institutions}
          accountsWithHistory={[...accountsWithHistory]}
          lastUpdated={Object.fromEntries(lastUpdated)}
          initialView={initialView}
        />
      </div>
    </NetWorthBasisProvider>
  );
}

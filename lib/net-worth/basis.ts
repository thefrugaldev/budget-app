import { monthShortYear } from "@/lib/budget";
import type {
  Account,
  NetWorthBasis,
  NetWorthBasisHeadline,
  NetWorthBasisSeries,
  NetWorthPoint,
  PriceLookup,
  Snapshot,
} from "@/types/net-worth";

import { monthlyNetWorthSeries, nestEggHistorySeries } from "./series";
import { accountValue, isNestEggAccount, signedContribution } from "./valuation";

/**
 * The **net worth basis** (#257, ADR 0003): which accounts a net worth figure
 * counts. Pure; no I/O.
 *
 * - `liquid` (the default) counts cash and investment assets, the nest-egg
 *   accounts ({@link isNestEggAccount}). It equals the nest egg, live and in
 *   history.
 * - `including-home` counts every asset, property included, minus every
 *   liability: the standard definition, and what `monthlyNetWorthSeries`
 *   computes.
 *
 * The home and the debts it secures move together: each is counted in exactly
 * one basis, the same one. Counting the mortgage without the home would show
 * every move and refinance as a loss.
 */

/** Whether an account counts toward net worth on a basis. Ignores `closedAt`; callers layer that on. */
export function isCountedInBasis(account: Pick<Account, "class" | "kind">, basis: NetWorthBasis): boolean {
  return basis === "including-home" || isNestEggAccount(account);
}

/**
 * The live headline for a basis at current prices. Closed accounts are left
 * out: they leave the live view but keep their history (ADR 0003). The
 * subtotals are returned on both bases, so a surface can name what isn't
 * counted ("Home $588K not counted").
 */
export function netWorthHeadlineForBasis(
  accounts: Account[],
  priceFor: PriceLookup,
  basis: NetWorthBasis,
): NetWorthBasisHeadline {
  let liquidAssets = 0;
  let property = 0;
  let liabilities = 0;
  let net = 0;
  for (const account of accounts) {
    if (account.closedAt) continue;
    const value = accountValue(account, priceFor);
    if (isCountedInBasis(account, basis)) net += signedContribution(account.class, value);
    if (account.class === "liability") liabilities += value;
    else if (isCountedInBasis(account, "liquid")) liquidAssets += value;
    else property += value;
  }
  const assets = liquidAssets + property;
  return { basis, net, liquidAssets, property, assets, liabilities };
}

/**
 * Both recorded histories (#257). `liquid` is the nest-egg history, so there
 * is one implementation of "cash and investments". `includingHome` is the
 * full monthly series from the first property or liability snapshot on:
 * before that there is only the liquid history, and starting earlier would
 * show the home and loan records beginning as a jump of their net value.
 */
export function netWorthBasisSeries(accounts: Account[], snapshots: Snapshot[]): NetWorthBasisSeries {
  const homeIds = new Set(accounts.filter((a) => !isCountedInBasis(a, "liquid")).map((a) => a.id));
  let first: string | null = null;
  for (const s of snapshots) {
    if (homeIds.has(s.accountId) && (first === null || s.date < first)) first = s.date;
  }
  const homeFromYm = first?.slice(0, 7) ?? null;
  const full = monthlyNetWorthSeries(accounts, snapshots);
  return {
    liquid: nestEggHistorySeries(accounts, snapshots),
    includingHome: homeFromYm === null ? full : full.filter((p) => p.ym >= homeFromYm),
    homeFromYm,
  };
}

/** The history a basis draws. */
export function seriesForBasis(series: NetWorthBasisSeries, basis: NetWorthBasis): NetWorthPoint[] {
  return basis === "liquid" ? series.liquid : series.includingHome;
}

/** The toggle's option labels, in order. */
export const NET_WORTH_BASIS_OPTIONS: readonly { value: NetWorthBasis; label: string }[] = [
  { value: "liquid", label: "Liquid" },
  { value: "including-home", label: "Including home" },
];

/**
 * One line under the toggle naming what the figures count (story 8), and for
 * Including home where its records begin (story 27).
 */
export function netWorthBasisNote(basis: NetWorthBasis, homeFromYm: string | null): string {
  if (basis === "liquid") return "Liquid: cash and investments. Home and debts not counted.";
  const from = homeFromYm ? ` Home and loans recorded from ${monthShortYear(homeFromYm)}.` : "";
  return `Including home: cash, investments and the home, minus what's owed.${from}`;
}

import type { Account, NetWorthBasis, Snapshot } from "@/types/net-worth";

import { accountTypeLabel } from "./account-type-label";
import { isCountedInBasis } from "./basis";

/**
 * Which accounts the per-account chart offers and shows, and what each line is
 * called (#263). Pure; no I/O.
 */

const byName = (a: Account, b: Account) =>
  a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * The selector's groups: open accounts, then closed ones, each sorted by name
 * (ties by id), so the order is stable between renders and visits.
 */
export function accountSelectorGroups(accounts: Account[]): { open: Account[]; closed: Account[] } {
  const sorted = [...accounts].sort(byName);
  return {
    open: sorted.filter((a) => !a.closedAt),
    closed: sorted.filter((a) => a.closedAt),
  };
}

/**
 * The accounts shown before the owner picks any: the open accounts the net
 * worth basis counts (`isCountedInBasis`), so the lines add up to the
 * Trajectory above. Liquid shows cash and investments; Including home adds
 * property and liabilities. Closed accounts are never in the default. Ids in
 * selector order.
 */
export function defaultAccountSelection(accounts: Account[], basis: NetWorthBasis): string[] {
  return accountSelectorGroups(accounts)
    .open.filter((a) => isCountedInBasis(a, basis))
    .map((a) => a.id);
}

/**
 * The selection after checking (`on`) or unchecking one account in the
 * picker (#263 chunk 3): ids in selector order, so colours and the legend
 * don't reshuffle. Unchecking the last account is ignored, so the chart
 * always shows at least one line. An unknown id is ignored.
 */
export function toggleAccountSelection(
  accounts: Account[],
  selected: readonly string[],
  id: string,
  on: boolean,
): string[] {
  const next = new Set(selected);
  if (on) next.add(id);
  else next.delete(id);
  const { open, closed } = accountSelectorGroups(accounts);
  const ordered = [...open, ...closed].map((a) => a.id).filter((x) => next.has(x));
  return ordered.length === 0 ? [...selected] : ordered;
}

/**
 * Whether two selections hold the same accounts, in any order. The chart
 * stores a pick that matches the basis default as "untouched" (#263), so it
 * keeps following the basis and Reset stays hidden.
 */
export function sameAccountSelection(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((id) => set.has(id));
}

/**
 * Each account's line label (story 9): its name, made distinct where names
 * repeat. Within a set of accounts sharing a name (ignoring case and edge
 * spaces), the first qualifier that tells them all apart is added after " · ":
 * the institution, then the account type, then both. If even that repeats, the
 * later accounts (in selector order) get " 2", " 3" and so on. A liability
 * adds " (owed)", because its line is the amount owed.
 */
export function accountLineLabels(accounts: Account[]): Map<string, string> {
  const { open, closed } = accountSelectorGroups(accounts);
  const groups = new Map<string, Account[]>();
  for (const account of [...open, ...closed]) {
    const key = account.name.trim().toLocaleLowerCase();
    let group = groups.get(key);
    if (!group) groups.set(key, (group = []));
    group.push(account);
  }

  const labels = new Map<string, string>();
  for (const group of groups.values()) {
    const names = group.length === 1 ? [group[0].name.trim()] : distinctNames(group);
    group.forEach((account, i) => {
      labels.set(account.id, account.class === "liability" ? `${names[i]} (owed)` : names[i]);
    });
  }
  return labels;
}

function distinctNames(group: Account[]): string[] {
  const institution = (a: Account) => a.institution?.trim() || "No institution";
  const qualifiers = [institution, accountTypeLabel, (a: Account) => `${institution(a)} · ${accountTypeLabel(a)}`];
  for (const qualify of qualifiers) {
    const names = group.map((a) => `${a.name.trim()} · ${qualify(a)}`);
    if (new Set(names.map((n) => n.toLocaleLowerCase())).size === names.length) return names;
  }
  // Still identical: number the repeats, keeping the first as is.
  const last = qualifiers[qualifiers.length - 1];
  const seen = new Map<string, number>();
  return group.map((a) => {
    const name = `${a.name.trim()} · ${last(a)}`;
    const key = name.toLocaleLowerCase();
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    return n === 1 ? name : `${name} ${n}`;
  });
}

/**
 * The month account-by-account records start, for the chart's note: the
 * earliest snapshot among the open cash and investment accounts. Earlier
 * history belongs to accounts since closed (such as a combined total recorded
 * before per-account check-ins), or to the home and loans. "YYYY-MM", or null
 * when no such account has a snapshot.
 */
export function accountRecordsStartYm(accounts: Account[], snapshots: Snapshot[]): string | null {
  const ids = new Set(accounts.filter((a) => !a.closedAt && isCountedInBasis(a, "liquid")).map((a) => a.id));
  let first: string | null = null;
  for (const s of snapshots) {
    if (ids.has(s.accountId) && (first === null || s.date < first)) first = s.date;
  }
  return first?.slice(0, 7) ?? null;
}

/**
 * Whether cash or investment history exists before `ym`, the month
 * account-by-account records start: history kept by accounts since closed,
 * such as a combined total recorded before per-account check-ins. The chart
 * says so only then, so the note never claims an earlier total that isn't
 * there.
 */
export function hasLiquidHistoryBefore(accounts: Account[], snapshots: Snapshot[], ym: string): boolean {
  const ids = new Set(accounts.filter((a) => isCountedInBasis(a, "liquid")).map((a) => a.id));
  return snapshots.some((s) => ids.has(s.accountId) && s.date.slice(0, 7) < ym);
}

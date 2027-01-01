"use client";

import { GroupedMultiSelect } from "@/components/ui/GroupedMultiSelect";
import { accountSelectorGroups } from "@/lib/net-worth/account-selection";
import type { Account } from "@/types/net-worth";

/**
 * Picks which accounts the By account chart draws (#263 chunk 3, stories
 * 4–7): every account as a checkbox, open then closed, with a Reset back to
 * the net worth basis default once the owner has changed it. The caller keeps
 * at least one account picked (`toggleAccountSelection`). A reading control,
 * so viewers use it too.
 */
export function NetWorthAccountPicker({
  accounts,
  labels,
  selected,
  onToggle,
  onReset,
}: {
  accounts: Account[];
  /** Line labels by account id (`accountLineLabels`). */
  labels: ReadonlyMap<string, string>;
  selected: readonly string[];
  onToggle: (id: string, on: boolean) => void;
  /** Returns to the basis default; null while the selection is the default. */
  onReset: (() => void) | null;
}) {
  const { open, closed } = accountSelectorGroups(accounts);
  const item = (a: Account) => ({ id: a.id, label: labels.get(a.id) ?? a.name });
  const groups = [
    { key: "open", label: "Open", items: open.map(item) },
    { key: "closed", label: "Closed", items: closed.map(item) },
  ].filter((g) => g.items.length > 0);
  const summary =
    selected.length === 1 ? (labels.get(selected[0]) ?? "1 account") : `${selected.length} accounts`;

  return (
    <GroupedMultiSelect
      triggerLabel={`Accounts shown: ${summary}`}
      summary={summary}
      title="Accounts"
      groups={groups}
      selected={new Set(selected)}
      onToggle={onToggle}
      action={onReset && { label: "Reset", onClick: onReset }}
    />
  );
}

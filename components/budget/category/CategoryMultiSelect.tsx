"use client";

import { useMemo } from "react";

import { CategoryIcon } from "@/components/budget/category/CategoryIcon";
import { GroupedMultiSelect } from "@/components/ui/GroupedMultiSelect";
import type { Category, CategoryKind } from "@/types/budget";

const KIND_LABELS = {
  expense: "Expenses",
  savings: "Savings",
  income: "Income",
} as const satisfies Record<CategoryKind, string>;
const KIND_ORDER = Object.keys(KIND_LABELS) as readonly CategoryKind[];

/**
 * Kind-grouped category multi-select for the global `/transactions` filter row
 * (issue #17 chunk 5, story 18). The category-detail list is single-category,
 * so this control only appears in global mode. Trigger mirrors the FilterRow's
 * native `<select>` styling and summarises the selection ("All categories" /
 * one name / "N categories"); the popover lists every category as a checkbox,
 * with a Clear shortcut (`GroupedMultiSelect`). Selection is controlled —
 * `selected` is the set of chosen category ids, empty meaning "all".
 */
export function CategoryMultiSelect({
  categories,
  selected,
  onChange,
}: {
  categories: Category[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const groups = useMemo(
    () =>
      KIND_ORDER.map((kind) => ({
        kind,
        label: KIND_LABELS[kind],
        items: categories.filter((c) => c.kind === kind),
      })).filter((g) => g.items.length > 0),
    [categories],
  );

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  function toggle(id: string, on: boolean) {
    if (on) onChange([...new Set([...selected, id])]);
    else onChange(selected.filter((s) => s !== id));
  }

  const summary =
    selected.length === 0
      ? "All categories"
      : selected.length === 1
        ? (categories.find((c) => c.id === selected[0])?.name ?? "1 category")
        : `${selected.length} categories`;

  return (
    <GroupedMultiSelect
      triggerLabel="Filter by category"
      summary={summary}
      summaryMuted={selected.length === 0}
      title="Categories"
      groups={groups.map((group) => ({
        key: group.kind,
        label: group.label,
        items: group.items.map((c) => ({
          id: c.id,
          label: c.name,
          icon: (
            <CategoryIcon
              category={c}
              className="size-4 rounded-none bg-transparent text-current"
              iconClassName="size-4"
            />
          ),
        })),
      }))}
      selected={selectedSet}
      onToggle={toggle}
      action={selected.length > 0 ? { label: "Clear", onClick: () => onChange([]) } : null}
    />
  );
}

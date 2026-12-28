import type { Category, CategoryKind } from "@/types/budget";
import type { EndedCategoryMode } from "@/types/category";

export const CATEGORY_KIND_LABELS = {
  expense: "Expenses",
  savings: "Savings",
  income: "Income",
} as const satisfies Record<CategoryKind, string>;
// Derived from the labels so adding a CategoryKind without a label is a
// compile error, and the picker can never silently drop a kind. Object.keys is
// typed as `string[]`, so cast back to the union.
const KIND_ORDER = Object.keys(CATEGORY_KIND_LABELS) as readonly CategoryKind[];

/**
 * True once a category's last active month is behind `ym`. A category ending
 * this month (`activeUntil === ym`) is still live, and one with a future end
 * date hasn't ended yet. Coarser `isCategoryEnded` (any end date set) is the
 * lifecycle-UI flag; this is the "retired by now" question a picker asks.
 */
export function hasCategoryEndedBy(category: Category, ym: string): boolean {
  return category.activeUntil !== undefined && category.activeUntil < ym;
}

/**
 * The picker's list: categories matching `query` (case-insensitive name
 * match), grouped by kind in a fixed order, with ended categories handled per
 * `mode` (`"hide"` keeps the ids in `keepIds`). Empty groups are dropped. Input order is kept within a group.
 */
export function groupPickerCategories(
  categories: readonly Category[],
  {
    query,
    currentMonth,
    mode,
    keepIds = [],
  }: {
    query: string;
    currentMonth: string;
    mode: EndedCategoryMode;
    keepIds?: readonly (string | undefined)[];
  },
): { key: CategoryKind | "ended"; label: string; items: Category[] }[] {
  const q = query.trim().toLowerCase();
  const matching = categories.filter((c) => q === "" || c.name.toLowerCase().includes(q));
  const isEnded = (c: Category) => hasCategoryEndedBy(c, currentMonth);
  const live = matching.filter(
    (c) => !isEnded(c) || (mode === "hide" && keepIds.includes(c.id)),
  );

  const groups: { key: CategoryKind | "ended"; label: string; items: Category[] }[] =
    KIND_ORDER.map((kind) => ({
      key: kind,
      label: CATEGORY_KIND_LABELS[kind],
      items: live.filter((c) => c.kind === kind),
    }));
  if (mode === "group") {
    groups.push({
      key: "ended",
      label: "Ended",
      items: KIND_ORDER.flatMap((kind) => matching.filter((c) => c.kind === kind && isEnded(c))),
    });
  }
  return groups.filter((g) => g.items.length > 0);
}

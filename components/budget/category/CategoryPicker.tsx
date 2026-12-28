"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { CategoryIcon } from "@/components/budget/category/CategoryIcon";
import { currentMonthKey, monthShortYear } from "@/lib/budget";
import {
  CATEGORY_KIND_LABELS,
  groupPickerCategories,
  hasCategoryEndedBy,
} from "@/lib/category/picker-groups";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/budget";
import type { EndedCategoryMode } from "@/types/category";

/**
 * Searchable, kind-grouped category selector. Extracted from TransactionForm
 * (issue #17 chunk 4) so the bulk-recategorise action can reuse the exact same
 * picker the Add/Edit form uses — categories grouped Expenses / Savings /
 * Income, filtered by name or emoji, single-select.
 *
 * `endedCategories` says what happens to categories that have ended:
 * the header-band switcher groups them under a trailing "Ended" heading, the
 * pickers that file a transaction hide them. A hidden-mode picker still keeps
 * the category it opened with, so editing a transaction filed under an ended
 * category never drops it from the list. Ended rows say "Ended Mar 2021" in
 * muted text, not the rose `EndedBadge`: the state is still a word, but a
 * stack of rose pills would out-shout the live categories the list is for.
 *
 * `label` overrides the "Category" heading (the bulk bar passes "Move to…");
 * pass `hideLabel` to drop the heading entirely. `autoFocusSearch` opens with
 * the search box focused — handy when the picker mounts inside a popover.
 */
export function CategoryPicker({
  categories,
  selectedId,
  onChange,
  endedCategories,
  label = "Category",
  hideLabel = false,
  autoFocusSearch = false,
  triggerAriaLabel,
  overlayPanel = false,
}: {
  categories: Category[];
  selectedId: string | undefined;
  onChange: (id: string) => void;
  endedCategories: EndedCategoryMode;
  label?: string;
  hideLabel?: boolean;
  autoFocusSearch?: boolean;
  /**
   * Accessible name for the trigger button when the visible `label` is hidden
   * or doesn't convey the action (e.g. the header-band CategorySwitcher, whose
   * trigger reads the current category but needs to announce "Switch category").
   */
  triggerAriaLabel?: string;
  /**
   * Float the panel as an absolute overlay instead of expanding inline. Off by
   * default so form usages keep pushing content down (their column has room);
   * the header-band CategorySwitcher opts in so opening the dropdown doesn't
   * reflow the page. Overlay mode also dismisses on outside-click / Escape.
   */
  overlayPanel?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  // The category the picker opened with: kept in hide mode even after the
  // user picks another, so they can change their mind back to it.
  const [initialId] = useState(selectedId);
  const selected = selectedId ? categories.find((c) => c.id === selectedId) : undefined;

  // A floating panel covers content, so it needs the dismissal affordances an
  // inline panel doesn't: click-away and Escape. Scoped to overlay mode so form
  // usages are untouched.
  useEffect(() => {
    if (!overlayPanel || !open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [overlayPanel, open]);

  // The panel only renders after a click, so reading the clock here never
  // differs between the server render and hydration.
  const currentMonth = currentMonthKey();
  const filtered = useMemo(
    () =>
      groupPickerCategories(categories, {
        query,
        currentMonth,
        mode: endedCategories,
        keepIds: [initialId, selectedId],
      }),
    [categories, query, currentMonth, endedCategories, initialId, selectedId],
  );

  return (
    <div ref={rootRef} className={cn("space-y-1", overlayPanel && "relative")}>
      {!hideLabel && (
        <span className="block text-xs font-medium text-muted-foreground">{label}</span>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={triggerAriaLabel}
        className="flex w-full items-center justify-between rounded-md bg-background px-2 py-1.5 text-left text-sm ring-1 ring-border outline-none focus:ring-ring"
      >
        {selected ? (
          <span className="flex items-center gap-2">
            <CategoryIcon
              category={selected}
              className="size-4 rounded-none bg-transparent text-current"
              iconClassName="size-4"
            />
            <span>{selected.name}</span>
            <span className="text-xs text-muted-foreground">
              · {CATEGORY_KIND_LABELS[selected.kind]}
            </span>
          </span>
        ) : (
          <span className="text-muted-foreground">Pick a category…</span>
        )}
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
      </button>

      {open && (
        <div
          className={cn(
            "rounded-md p-2 ring-1 ring-border",
            overlayPanel
              ? "absolute left-0 right-0 top-full z-20 mt-1 bg-popover shadow-md"
              : "bg-card",
          )}
        >
          <div className="mb-2 flex items-center gap-2 rounded-md bg-background px-2 py-1 ring-1 ring-border">
            <Search className="size-3.5 text-muted-foreground" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search categories"
              autoFocus={autoFocusSearch}
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
          <div className="max-h-60 space-y-2 overflow-auto">
            {filtered.length === 0 && (
              <p className="px-2 py-3 text-center text-xs text-muted-foreground">
                No categories match.
              </p>
            )}
            {filtered.map((group) => (
              <div key={group.key}>
                <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.label}
                </p>
                <ul>
                  {group.items.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onChange(c.id);
                          setOpen(false);
                          setQuery("");
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted",
                          selectedId === c.id && "bg-muted",
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <CategoryIcon
                            category={c}
                            className="size-4 shrink-0 rounded-none bg-transparent text-current"
                            iconClassName="size-4"
                          />
                          <span className="truncate">{c.name}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          {c.activeUntil && hasCategoryEndedBy(c, currentMonth) && (
                            <span className="text-xs text-muted-foreground">
                              Ended {monthShortYear(c.activeUntil)}
                            </span>
                          )}
                          {selectedId === c.id && <Check className="size-4" aria-hidden />}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

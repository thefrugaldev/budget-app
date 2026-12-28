"use client";

import { Check } from "lucide-react";

import { useTrendsCompare } from "@/hooks/useTrendsCompare";
import { MAX_COMPARE_YEARS } from "@/lib/trends";
import { cn } from "@/lib/utils";

import { ControlSelect } from "./ControlSelect";

const OPTIONS = {
  last2: "Last 2 years",
  range: "Earlier years' range",
  years: "Chosen years",
} as const;

/**
 * Compare with for the spending charts (#236 chunk 12; stories 38, 40, 41):
 * the last 2 years, the earlier years' range (only when there are enough
 * complete earlier years), or chosen years. Both Spending pace and Monthly
 * expenses by year show one, bound to the same URL param, so changing either
 * changes both.
 *
 * "Chosen years" adds a row of year toggles (`aria-pressed`, a check mark as
 * well as the fill, so the state isn't colour alone). Up to
 * `MAX_COMPARE_YEARS` can be on; past that, the rest stay off until one is
 * turned off, and the group's hint says so. Switching to "Chosen years"
 * starts from last year; turning the last year off goes back to the default.
 */
export function CompareControl({
  chart,
  choosable,
  rangeYears,
}: {
  /** The chart's title, for the year group's accessible name. */
  chart: string;
  /** Earlier years with data, newest first (`compareChoices`). */
  choosable: number[];
  /** Complete earlier years for the range; empty hides that option. */
  rangeYears: number[];
}) {
  const rangeAvailable = rangeYears.length > 0;
  const [compare, setCompare] = useTrendsCompare(choosable, rangeAvailable);
  if (choosable.length === 0) return null;

  const options = (["last2", "range", "years"] as const)
    .filter((k) => k !== "range" || rangeAvailable)
    .map((k) => ({ value: k, label: OPTIONS[k] }));
  const chosen = compare.kind === "years" ? compare.years : [];
  const full = chosen.length >= MAX_COMPARE_YEARS;

  const toggle = (year: number) => {
    const next = chosen.includes(year) ? chosen.filter((y) => y !== year) : [...chosen, year];
    setCompare(next.length > 0 ? { kind: "years", years: [...next].sort((a, b) => b - a) } : { kind: "last2" });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ControlSelect
        label="Compare with"
        value={compare.kind}
        options={options}
        onChange={(next) => {
          if (next === "years") setCompare({ kind: "years", years: [choosable[0]] });
          else setCompare(next === "range" ? { kind: "range" } : { kind: "last2" });
        }}
      />
      {compare.kind === "years" && (
        <div role="group" aria-label={`Years to compare on ${chart}, up to ${MAX_COMPARE_YEARS}`} className="flex flex-wrap items-center gap-1">
          {choosable.map((year) => {
            const on = chosen.includes(year);
            return (
              <button
                key={year}
                type="button"
                aria-pressed={on}
                disabled={!on && full}
                onClick={() => toggle(year)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ring-1 transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                  on
                    ? "bg-primary text-primary-foreground ring-primary"
                    : "bg-background text-muted-foreground ring-border enabled:hover:bg-muted enabled:hover:text-foreground",
                )}
              >
                {on && <Check aria-hidden className="size-3" />}
                {year}
              </button>
            );
          })}
          {full && <span className="text-xs text-muted-foreground">Up to {MAX_COMPARE_YEARS}</span>}
        </div>
      )}
    </div>
  );
}

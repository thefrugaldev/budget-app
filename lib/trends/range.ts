import { shiftMonth } from "@/lib/budget";
import type { TrendsRange } from "@/types/trends";

/**
 * The Range window for month-by-month Trends charts (#236 chunk 5): a trailing
 * 1, 3 or 5 years, anchored on the newest month with data, or All. This is
 * deliberately not the budget range presets (`this-month`, `ytd` …), which
 * are short calendar scopes for Pulse and Transactions. Pure; no I/O.
 */

/** Every range, shortest first: the control's order. */
export const TRENDS_RANGES: readonly TrendsRange[] = ["1y", "3y", "5y", "all"];

const RANGE_YEARS: Record<Exclude<TrendsRange, "all">, number> = { "1y": 1, "3y": 3, "5y": 5 };

/** The control's short label: "1Y", "3Y", "5Y", "All". */
export function rangeLabel(range: TrendsRange): string {
  return range === "all" ? "All" : range.toUpperCase();
}

/**
 * The trailing window of a month-keyed series (oldest first) for `range`: every
 * point from `range` years before the newest month through the newest. That
 * includes the month exactly N years back, so the window's change spans N full
 * years. A range longer than the history returns the whole series, and All
 * always does.
 */
export function rangeWindow<T extends { ym: string }>(series: T[], range: TrendsRange): T[] {
  const newest = series.at(-1);
  if (!newest || range === "all") return series;
  const from = shiftMonth(newest.ym, -12 * RANGE_YEARS[range]);
  return series.filter((p) => p.ym >= from);
}

/**
 * The trailing window of a series of monthly *changes* (each point is the
 * change into its month, oldest first) for `range`: the last 12 × N months,
 * so a 3-year window holds exactly 36 changes and their sum is the change
 * over those 3 years (#236 chunk 6). `rangeWindow` keeps one more point,
 * which is right for levels, where the first point is the window's start.
 * A range longer than the history returns the whole series, and All always
 * does.
 */
export function rangeMonths<T extends { ym: string }>(series: T[], range: TrendsRange): T[] {
  const newest = series.at(-1);
  if (!newest || range === "all") return series;
  const after = shiftMonth(newest.ym, -12 * RANGE_YEARS[range]);
  return series.filter((p) => p.ym > after);
}

/**
 * The ranges worth offering for `series`: each preset whose window is shorter
 * than All, then All. A preset that would draw the same as All does nothing,
 * so it's left out (story 14). `window` is how the chart trims the series:
 * `rangeWindow` (the default) or `rangeMonths`.
 */
export function rangeOptions<T extends { ym: string }>(
  series: T[],
  window: (series: T[], range: TrendsRange) => T[] = rangeWindow,
): TrendsRange[] {
  return TRENDS_RANGES.filter((r) => r === "all" || window(series, r).length < series.length);
}

/**
 * The range to draw: `requested` when it's offered, otherwise All. A preset
 * that isn't offered covers the whole history, so All is what it would show
 * anyway (story 13), and the control then marks All as selected.
 */
export function resolveRange(requested: TrendsRange, options: readonly TrendsRange[]): TrendsRange {
  return options.includes(requested) ? requested : "all";
}

/** How a summary names the window: "over the last year", "over the last 3 years"; `null` for All. */
export function rangeSpanWords(range: TrendsRange): string | null {
  if (range === "all") return null;
  const years = RANGE_YEARS[range];
  return years === 1 ? "over the last year" : `over the last ${years} years`;
}

/** The window's start, said relative to its end: "A year earlier", "3 years earlier"; `null` for All. */
export function rangeStartWords(range: TrendsRange): string | null {
  if (range === "all") return null;
  const years = RANGE_YEARS[range];
  return years === 1 ? "A year earlier" : `${years} years earlier`;
}

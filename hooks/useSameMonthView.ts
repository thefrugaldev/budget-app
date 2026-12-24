"use client";

import { useSearchParam } from "@/hooks/useSearchParam";
import { TRENDS_PARAMS, monthOfYm, parseMonthParam, parseYearsBackParam, sameMonthComparison } from "@/lib/trends";
import type { NetWorthPoint } from "@/types/net-worth";
import type { SameMonthComparison } from "@/types/trends";

/** "Years back" when the URL doesn't say: every prior year (story 13). */
export const SAME_MONTH_DEFAULT_YEARS_BACK = "all";

export type SameMonthView = {
  /** The chosen month of the year, 1–12; defaults to the newest month with data (story 12). */
  month: number;
  defaultMonth: number;
  /** The comparison for that month and "Years back", or `null` when the series doesn't reach it. */
  comparison: SameMonthComparison | null;
};

/**
 * The same-month chart's state (#216 C3), read from the URL its controls
 * write. The chart and its controls both use it, so the "Years back" ceiling
 * is the one for the chosen month: a month the series starts after has one
 * fewer prior year. Needs a `<Suspense>` boundary (useSearchParams).
 */
export function useSameMonthView(series: NetWorthPoint[]): SameMonthView {
  const [rawMonth] = useSearchParam(TRENDS_PARAMS.month);
  const [rawYears] = useSearchParam(TRENDS_PARAMS.yearsBack);
  const defaultMonth = series.length > 0 ? monthOfYm(series[series.length - 1].ym) : 1;
  const month = parseMonthParam(rawMonth, defaultMonth);
  const available = sameMonthComparison(series, month, "all")?.availableYearsBack ?? 0;
  const yearsBack = parseYearsBackParam(rawYears, available, SAME_MONTH_DEFAULT_YEARS_BACK);
  return { month, defaultMonth, comparison: sameMonthComparison(series, month, yearsBack) };
}

"use client";

import { useSearchParam } from "@/hooks/useSearchParam";
import { TRENDS_PARAMS, compareParamValue, parseCompareParam } from "@/lib/trends";
import type { TrendsCompare } from "@/types/trends";

/**
 * The spending charts' shared Compare with choice (#236 chunk 12, stories 40,
 * 41), kept in the URL under one param, so Spending pace, Monthly expenses by
 * year and their controls always agree and a view can be bookmarked.
 * `choosable` and `rangeAvailable` come from `compareChoices`; a URL value
 * they can't honour reads as the default, the last 2 years, which clears the
 * param. Needs a `<Suspense>` boundary, like `useSearchParam`.
 */
export function useTrendsCompare(
  choosable: readonly number[],
  rangeAvailable: boolean,
): [TrendsCompare, (next: TrendsCompare) => void] {
  const [raw, setRaw] = useSearchParam(TRENDS_PARAMS.compare);
  const compare = parseCompareParam(raw, choosable, rangeAvailable);
  return [compare, (next) => setRaw(compareParamValue(next))];
}

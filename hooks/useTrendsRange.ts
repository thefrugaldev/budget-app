"use client";

import { useSearchParam } from "@/hooks/useSearchParam";
import { parseRangeParam, resolveRange } from "@/lib/trends";
import type { TrendsRange } from "@/types/trends";

/**
 * One Trends chart's Range (1Y / 3Y / 5Y / All, #236 chunk 5), kept in the URL
 * under `param`. The chart and its `RangeControl` both read it here, so they
 * always agree. A missing or malformed value falls back to `defaultRange`, and
 * a range that isn't among `options` (it would show the same as All) reads as
 * All. Setting the default clears the param, so the plain page keeps a clean
 * URL. Needs a `<Suspense>` boundary, like `useSearchParam`.
 */
export function useTrendsRange(
  param: string,
  options: readonly TrendsRange[],
  defaultRange: TrendsRange,
): [TrendsRange, (next: TrendsRange) => void] {
  const [raw, setRaw] = useSearchParam(param);
  const range = resolveRange(parseRangeParam(raw, defaultRange), options);
  return [range, (next) => setRaw(next === defaultRange ? null : next)];
}

"use client";

import type { ReactNode } from "react";

import { TrendsNetWorthContext } from "@/hooks/trends-net-worth-context";
import { useSearchParam } from "@/hooks/useSearchParam";
import { TRENDS_PARAMS, parseLiabilitiesParam, seriesForMode } from "@/lib/trends";
import type { TrendsNetWorthSeries } from "@/types/trends";

/**
 * Provides the series the URL's liabilities param selects (#216 chunk 10).
 * Reads `useSearchParams`, so it renders inside `TrendsNetWorthProvider`'s
 * Suspense boundary.
 */
export function TrendsNetWorthFromUrl({ series, children }: { series: TrendsNetWorthSeries; children: ReactNode }) {
  const [raw] = useSearchParam(TRENDS_PARAMS.liabilities);
  return (
    <TrendsNetWorthContext.Provider value={seriesForMode(series, parseLiabilitiesParam(raw))}>
      {children}
    </TrendsNetWorthContext.Provider>
  );
}

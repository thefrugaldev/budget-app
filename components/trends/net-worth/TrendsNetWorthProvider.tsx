"use client";

import { Suspense, type ReactNode } from "react";

import { TrendsNetWorthContext } from "@/hooks/trends-net-worth-context";
import { netWorthView } from "@/lib/trends";
import type { TrendsNetWorthSeries } from "@/types/trends";

import { TrendsNetWorthFromUrl } from "./TrendsNetWorthFromUrl";

/**
 * Gives the Trends charts the series the liabilities switch selects (#216
 * chunk 10), read from the URL so the switch needs no server round trip.
 * Until the URL is readable (the Suspense fallback), it provides the default,
 * assets only, so the charts never render blank.
 */
export function TrendsNetWorthProvider({ series, children }: { series: TrendsNetWorthSeries; children: ReactNode }) {
  return (
    <Suspense
      fallback={<TrendsNetWorthContext.Provider value={netWorthView(series, "exclude")}>{children}</TrendsNetWorthContext.Provider>}
    >
      <TrendsNetWorthFromUrl series={series}>{children}</TrendsNetWorthFromUrl>
    </Suspense>
  );
}

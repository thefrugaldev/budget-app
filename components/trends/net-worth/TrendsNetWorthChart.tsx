"use client";

import { useNetWorthBasisView } from "@/hooks/useNetWorthBasisView";
import type { MonthlyTrendPoint } from "@/types/budget";

import { GrowthSources } from "./GrowthSources";
import { MonthlyNetWorthChange } from "./MonthlyNetWorthChange";
import { NetWorthOverTime } from "./NetWorthOverTime";
import { SameMonthEachYear } from "./SameMonthEachYear";

/**
 * One Trends net worth chart (C1–C5), drawn from the history the section's
 * basis toggle selects (#257). The charts themselves still take a plain
 * `series`; this picks it on the client, so switching basis redraws without a
 * server round trip. Several read the URL, so the page renders this inside a
 * Suspense boundary.
 */
export function TrendsNetWorthChart({
  id,
  flows,
  currentYm,
}: {
  id: "C1" | "C2" | "C3" | "C4-C5";
  /** Monthly spent and saved, for C4–C5's split of the change. */
  flows: MonthlyTrendPoint[];
  currentYm: string;
}) {
  const { series } = useNetWorthBasisView();
  switch (id) {
    case "C1":
      return <NetWorthOverTime series={series} currentYm={currentYm} />;
    case "C2":
      return <MonthlyNetWorthChange series={series} currentYm={currentYm} />;
    case "C3":
      return <SameMonthEachYear series={series} currentYm={currentYm} />;
    case "C4-C5":
      return <GrowthSources series={series} flows={flows} currentYm={currentYm} />;
  }
}

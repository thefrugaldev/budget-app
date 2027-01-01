"use client";

import { RangeControl } from "@/components/trends/RangeControl";
import { useNetWorthBasisView } from "@/hooks/useNetWorthBasisView";
import {
  CHANGE_DEFAULT_RANGE,
  NET_WORTH_DEFAULT_RANGE,
  TRENDS_PARAMS,
  growthRangeOptions,
  growthSources,
  monthlyNetWorthChange,
  rangeMonths,
  rangeOptions,
} from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";

import { GrowthControls } from "./GrowthControls";
import { SameMonthControls } from "./SameMonthControls";

/**
 * A Trends net worth chart's own controls (C1–C5), worked out from the history
 * the basis toggle selects (#257): the Including home history starts later, so
 * its ranges and years-back can differ from Liquid's. Reads the URL, so the
 * page renders this inside a Suspense boundary.
 */
export function TrendsNetWorthControls({
  id,
  chart,
  flows,
}: {
  id: "C1" | "C2" | "C3" | "C4-C5";
  /** The chart's title, for the controls' accessible names. */
  chart: string;
  /** Monthly spent and saved, for C4–C5's ranges. */
  flows: MonthlyTrendPoint[];
}) {
  const { series } = useNetWorthBasisView();
  switch (id) {
    case "C1":
      return (
        <RangeControl
          chart={chart}
          param={TRENDS_PARAMS.netWorthRange}
          options={rangeOptions(series)}
          defaultRange={NET_WORTH_DEFAULT_RANGE}
        />
      );
    case "C2":
      return (
        <RangeControl
          chart={chart}
          param={TRENDS_PARAMS.changeRange}
          options={rangeOptions(monthlyNetWorthChange(series), rangeMonths)}
          defaultRange={CHANGE_DEFAULT_RANGE}
        />
      );
    case "C3":
      return <SameMonthControls series={series} />;
    case "C4-C5":
      return (
        <GrowthControls
          chart={chart}
          options={{
            monthly: growthRangeOptions(growthSources(series, flows, "monthly"), "monthly"),
            rolling12: growthRangeOptions(growthSources(series, flows, "rolling12"), "rolling12"),
          }}
        />
      );
  }
}

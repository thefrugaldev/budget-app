"use client";

import { PeriodControl } from "@/components/trends/PeriodControl";
import { RangeControl } from "@/components/trends/RangeControl";
import { useSearchParam } from "@/hooks/useSearchParam";
import { TRENDS_PARAMS, growthDefaultRange, parsePeriodParam } from "@/lib/trends";
import type { GrowthPeriod, TrendsRange } from "@/types/trends";

/**
 * Where growth came from's controls (#216 C4, C5; #236 chunk 6): the Yearly /
 * Monthly / Rolling 12 period, and for Monthly and Rolling 12 a Range. Yearly
 * has a handful of columns and takes no range, so the Range is absent there,
 * not disabled. `options` are worked out on the server for each view, so the
 * series needn't be sent twice.
 */
export function GrowthControls({
  chart,
  options,
}: {
  chart: string;
  options: Record<Exclude<GrowthPeriod, "yearly">, TrendsRange[]>;
}) {
  const [raw] = useSearchParam(TRENDS_PARAMS.period);
  const period = parsePeriodParam(raw);
  return (
    <>
      <PeriodControl />
      {period !== "yearly" && (
        <RangeControl
          chart={chart}
          param={TRENDS_PARAMS.growthRange}
          options={options[period]}
          defaultRange={growthDefaultRange(period)}
        />
      )}
    </>
  );
}

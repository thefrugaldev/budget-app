"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useTrendsRange } from "@/hooks/useTrendsRange";
import { rangeLabel } from "@/lib/trends";
import type { TrendsRange } from "@/types/trends";

/**
 * The 1Y / 3Y / 5Y / All switch for one month-by-month Trends chart (#236
 * chunk 5), kept in the URL under `param`. Built on `SegmentedControl` like
 * `PeriodControl`, so it looks and behaves the same: a labelled radio group,
 * arrow keys to move, a visible focus ring. `options` comes from
 * `rangeOptions`, which leaves out ranges that would show the same as All;
 * with only All left there is nothing to choose, so it draws nothing.
 *
 * Several charts on the page have one, so each group's accessible name says
 * which chart it ranges ("Range for Saved vs. spent"), not a bare "Range".
 */
export function RangeControl({
  chart,
  param,
  options,
  defaultRange,
}: {
  /** The chart's title, for the group's accessible name. */
  chart: string;
  param: string;
  options: readonly TrendsRange[];
  defaultRange: TrendsRange;
}) {
  const [range, setRange] = useTrendsRange(param, options, defaultRange);
  if (options.length < 2) return null;
  return (
    <SegmentedControl
      label={`Range for ${chart}`}
      options={options.map((r) => ({ value: r, label: rangeLabel(r) }))}
      value={range}
      onChange={setRange}
    />
  );
}

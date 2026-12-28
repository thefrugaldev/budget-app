"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { TRENDS_COLORS } from "@/components/trends/trends-colors";
import { LineChart } from "@/components/charts/LineChart";
import { useTrendsRange } from "@/hooks/useTrendsRange";
import { fmt, monthLabel, monthShortYear } from "@/lib/budget";
import { yearTicks } from "@/lib/charts/year-ticks";
import { netWorthPointDetail } from "@/lib/net-worth/point-detail";
import {
  NET_WORTH_DEFAULT_RANGE,
  TRENDS_PARAMS,
  isMonthInProgress,
  netWorthRangeSummary,
  rangeOptions,
  rangeWindow,
  soFar,
} from "@/lib/trends";
import type { NetWorthPoint } from "@/types/net-worth";

/**
 * Net worth over time (#216 C1, story 9): the recorded history as one line, so
 * the overall direction reads at a glance. It draws the same monthly series as
 * the Net worth page's trajectory (story 8), over every month by default, and
 * each month reveals its value and change from the month
 * before, worded the same way. A one-line summary states the start and end in
 * text, and an sr-only table carries every month.
 *
 * The Range in the URL (#236 chunk 5, default All) trims all of it to a
 * trailing window: the line, the summary ("… up $X (+Y%) over the last 3
 * years") and the table. The first month's change still compares with the
 * month before the window, so it isn't shown as a change from nothing.
 *
 * The month in progress (#236 chunk 7) ends the line with a dashed segment and
 * a hollow marker, and its tooltip and table row say "so far".
 */
export function NetWorthOverTime({ series, currentYm }: { series: NetWorthPoint[]; currentYm: string }) {
  const [range] = useTrendsRange(TRENDS_PARAMS.netWorthRange, rangeOptions(series), NET_WORTH_DEFAULT_RANGE);
  const shown = rangeWindow(series, range);
  if (shown.length === 0) return null;
  const offset = series.length - shown.length;
  const summary = netWorthRangeSummary(shown, range);

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <LineChart
        points={shown.map((p) => ({
          label: monthShortYear(p.ym),
          value: p.net,
          inProgress: isMonthInProgress(p.ym, currentYm),
        }))}
        baseline="fit"
        area
        className={TRENDS_COLORS.netWorth}
        ariaLabel={`Net worth by month. ${summary}`}
        formatPoint={(_, i) =>
          netWorthPointDetail(series[offset + i], series[offset + i - 1], isMonthInProgress(shown[i].ym, currentYm))
        }
        xTicks={yearTicks(shown.map((p) => p.ym))}
      />
      <ChartDataTable
        caption="Net worth by month"
        columns={["Month", "Net worth"]}
        rows={shown.map((p) => ({
          key: p.ym,
          header: soFar(monthLabel(p.ym), isMonthInProgress(p.ym, currentYm)),
          cells: [fmt(p.net)],
        }))}
      />
    </>
  );
}

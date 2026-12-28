"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { MultiLineChart } from "@/components/charts/MultiLineChart";
import { TRENDS_COLORS } from "@/components/trends/trends-colors";
import { useTrendsRange } from "@/hooks/useTrendsRange";
import { fmt, monthLabel, monthShortYear } from "@/lib/budget";
import { yearTicks } from "@/lib/charts/year-ticks";
import {
  ROLLING_DEFAULT_RANGE,
  ROLLING_SAVED_LABEL,
  ROLLING_SPENT_LABEL,
  TRENDS_PARAMS,
  isMonthInProgress,
  rangeOptions,
  rangeWindow,
  rollingFlows,
  rollingFlowsDetail,
  rollingFlowsSummary,
  soFar,
} from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";

/**
 * Savings against expenses as rolling 12-month totals (#216 C9, story 23):
 * each month's point is the trailing year's sum, so one-off months don't
 * distort the trend and a widening or narrowing gap shows. Savings is the
 * solid line, expenses dashed; the summary says the latest gap and the gap a
 * start of the window in words, and an sr-only table lists every month.
 *
 * The Range in the URL (#236 chunk 5, default All) trims the drawn months;
 * each month is still the sum of its own trailing 12, computed over the whole
 * history first, so a 1Y view isn't missing the year before it.
 *
 * The 12 months to the month in progress (#236 chunk 7) end both lines with a
 * dashed segment and a hollow marker, and say "so far" in words.
 */
export function RollingSavedVsSpent({ flows, currentYm }: { flows: MonthlyTrendPoint[]; currentYm: string }) {
  const all = rollingFlows(flows);
  const [range] = useTrendsRange(TRENDS_PARAMS.rollingRange, rangeOptions(all), ROLLING_DEFAULT_RANGE);
  const points = rangeWindow(all, range);
  if (points.length === 0) return null;
  const summary = rollingFlowsSummary(points, range, currentYm);
  const lastInProgress = isMonthInProgress(points[points.length - 1].ym, currentYm);

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <MultiLineChart
        labels={points.map((p) => monthShortYear(p.ym))}
        series={[
          { key: "saved", label: ROLLING_SAVED_LABEL, colorClass: TRENDS_COLORS.saved, values: points.map((p) => p.saved), inProgress: lastInProgress },
          { key: "spent", label: ROLLING_SPENT_LABEL, colorClass: TRENDS_COLORS.spent, values: points.map((p) => p.spent), inProgress: lastInProgress },
        ]}
        ariaLabel={`Savings and expenses, rolling 12-month totals. ${summary}`}
        maxLabels={6}
        xTicks={yearTicks(points.map((p) => p.ym))}
        detail={(i) => rollingFlowsDetail(points[i], currentYm)}
      />
      <ChartDataTable
        caption="Savings and expenses, rolling 12-month totals"
        columns={["12 months to", ROLLING_SAVED_LABEL, ROLLING_SPENT_LABEL]}
        rows={points.map((p) => ({
          key: p.ym,
          header: soFar(monthLabel(p.ym), isMonthInProgress(p.ym, currentYm)),
          cells: [fmt(p.saved), fmt(p.spent)],
        }))}
      />
    </>
  );
}

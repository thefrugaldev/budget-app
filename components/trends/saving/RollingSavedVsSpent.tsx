"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { MultiLineChart } from "@/components/charts/MultiLineChart";
import { fmt, monthLabel, monthShortYear } from "@/lib/budget";
import { yearTicks } from "@/lib/charts/year-ticks";
import {
  ROLLING_SAVED_LABEL,
  ROLLING_SPENT_LABEL,
  rollingFlows,
  rollingFlowsDetail,
  rollingFlowsSummary,
} from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";

/**
 * Savings against expenses as rolling 12-month totals (#216 C9, story 23):
 * each month's point is the trailing year's sum, so one-off months don't
 * distort the trend and a widening or narrowing gap shows. Savings is the
 * solid line, expenses dashed; the summary says the latest gap and the gap a
 * year earlier in words, and an sr-only table lists every month.
 */
export function RollingSavedVsSpent({ flows }: { flows: MonthlyTrendPoint[] }) {
  const points = rollingFlows(flows);
  if (points.length === 0) return null;
  const summary = rollingFlowsSummary(points);

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <MultiLineChart
        labels={points.map((p) => monthShortYear(p.ym))}
        series={[
          { key: "saved", label: ROLLING_SAVED_LABEL, colorClass: "text-chart-2", values: points.map((p) => p.saved) },
          { key: "spent", label: ROLLING_SPENT_LABEL, colorClass: "text-chart-1", values: points.map((p) => p.spent) },
        ]}
        ariaLabel={`Savings and expenses, rolling 12-month totals. ${summary}`}
        maxLabels={6}
        xTicks={yearTicks(points.map((p) => p.ym))}
        detail={(i) => rollingFlowsDetail(points[i])}
      />
      <ChartDataTable
        caption="Savings and expenses, rolling 12-month totals"
        columns={["12 months to", ROLLING_SAVED_LABEL, ROLLING_SPENT_LABEL]}
        rows={points.map((p) => ({
          key: p.ym,
          header: monthLabel(p.ym),
          cells: [fmt(p.saved), fmt(p.spent)],
        }))}
      />
    </>
  );
}

"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { LineChart } from "@/components/charts/LineChart";
import { fmt, monthLabel, monthShortYear } from "@/lib/budget";
import { yearTicks } from "@/lib/charts/year-ticks";
import { netWorthPointDetail } from "@/lib/net-worth/point-detail";
import type { NetWorthPoint } from "@/types/net-worth";

/**
 * Net worth over time (#216 C1, story 9): the whole recorded history as one
 * line, so the overall direction reads at a glance. It draws the same monthly
 * series as the Net worth page's trajectory (story 8), over every month rather
 * than a window, and each month reveals its value and change from the month
 * before, worded the same way. A one-line summary states the start and end in
 * text, and an sr-only table carries every month.
 */
export function NetWorthOverTime({ series }: { series: NetWorthPoint[] }) {
  if (series.length === 0) return null;
  const first = series[0];
  const last = series[series.length - 1];
  const summary = `From ${fmt(first.net)} in ${monthLabel(first.ym)} to ${fmt(last.net)} in ${monthLabel(last.ym)}.`;

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <LineChart
        points={series.map((p) => ({ label: monthShortYear(p.ym), value: p.net }))}
        baseline="fit"
        area
        ariaLabel={`Net worth by month. ${summary}`}
        formatPoint={(_, i) => netWorthPointDetail(series[i], series[i - 1])}
        xTicks={yearTicks(series.map((p) => p.ym))}
      />
      <ChartDataTable
        caption="Net worth by month"
        columns={["Month", "Net worth"]}
        rows={series.map((p) => ({ key: p.ym, header: monthLabel(p.ym), cells: [fmt(p.net)] }))}
      />
    </>
  );
}

"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { DivergingColumns } from "@/components/charts/DivergingColumns";
import { fmt, monthLabel, monthShortYear } from "@/lib/budget";
import { direction, directionLabel } from "@/lib/charts/columns";
import { yearTicks } from "@/lib/charts/year-ticks";
import { monthlyNetWorthChange } from "@/lib/trends";
import type { NetWorthChange } from "@/types/trends";
import type { NetWorthPoint } from "@/types/net-worth";

const UP = "text-chart-2";
const DOWN = "text-chart-3";

/** "Up $1,200", "Down $300" or "No change": direction in words. */
function changeWords(change: number): string {
  const dir = direction(change);
  return dir === "flat" ? directionLabel(dir) : `${directionLabel(dir)} ${fmt(Math.abs(change))}`;
}

/**
 * Monthly change in net worth (#216 C2, story 10): one column per month, above
 * the zero line for an up month and below it for a down month. Direction never
 * rests on color: the column's side of zero shows it, and the tooltip, point
 * labels, the up/down count and the sr-only table all say "Up" or "Down" in
 * words. The legend names the two colors.
 */
export function MonthlyNetWorthChange({ series }: { series: NetWorthPoint[] }) {
  const changes: NetWorthChange[] = monthlyNetWorthChange(series);
  if (changes.length === 0) return null;

  const up = changes.filter((c) => direction(c.change) === "up").length;
  const down = changes.filter((c) => direction(c.change) === "down").length;
  const summary =
    `${up} up month${up === 1 ? "" : "s"} and ${down} down month${down === 1 ? "" : "s"} ` +
    `since ${monthLabel(series[0].ym)}.`;

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <DivergingColumns
        data={changes.map((c) => ({ label: monthShortYear(c.ym), value: c.change }))}
        ariaLabel={`Monthly change in net worth. ${summary}`}
        upClassName={UP}
        downClassName={DOWN}
        xTicks={yearTicks(changes.map((c) => c.ym))}
        formatColumn={(_, i) => ({
          title: monthLabel(changes[i].ym),
          detail: `${changeWords(changes[i].change)}\nNet worth ${fmt(changes[i].net)}`,
        })}
      />
      <ChartLegend
        className="mt-2"
        series={[
          { key: "up", label: "Up month", colorClass: UP },
          { key: "down", label: "Down month", colorClass: DOWN },
        ]}
      />
      <ChartDataTable
        caption="Monthly change in net worth"
        columns={["Month", "Change", "Net worth"]}
        rows={changes.map((c) => ({
          key: c.ym,
          header: monthLabel(c.ym),
          cells: [changeWords(c.change), fmt(c.net)],
        }))}
      />
    </>
  );
}

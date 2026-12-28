"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { DivergingColumns } from "@/components/charts/DivergingColumns";
import { TRENDS_COLORS } from "@/components/trends/trends-colors";
import { useTrendsRange } from "@/hooks/useTrendsRange";
import { fmt, monthLabel, monthShortYear } from "@/lib/budget";
import { direction, directionLabel } from "@/lib/charts/columns";
import { yearTicks } from "@/lib/charts/year-ticks";
import {
  CHANGE_DEFAULT_RANGE,
  TRENDS_PARAMS,
  isMonthInProgress,
  monthlyChangeSummary,
  monthlyNetWorthChange,
  rangeMonths,
  rangeOptions,
  soFar,
} from "@/lib/trends";
import type { NetWorthChange } from "@/types/trends";
import type { NetWorthPoint } from "@/types/net-worth";

const UP = TRENDS_COLORS.up;
const DOWN = TRENDS_COLORS.down;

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
 *
 * The Range in the URL (#236 chunk 6) opens on 3 years, so the columns stay
 * wide enough to read as history grows. It keeps exactly 12 × N months, and
 * the summary, columns and table all cover just those.
 *
 * The month in progress (#236 chunk 7) draws light inside a dashed outline,
 * says "so far" in its tooltip and table row, and isn't in the up/down count,
 * so a part-month never reads as a finished drop.
 */
export function MonthlyNetWorthChange({ series, currentYm }: { series: NetWorthPoint[]; currentYm: string }) {
  const all: NetWorthChange[] = monthlyNetWorthChange(series);
  const [range] = useTrendsRange(TRENDS_PARAMS.changeRange, rangeOptions(all, rangeMonths), CHANGE_DEFAULT_RANGE);
  const changes = rangeMonths(all, range);
  if (changes.length === 0) return null;

  const summary = monthlyChangeSummary(changes, range, currentYm);
  const name = (c: NetWorthChange) => soFar(monthLabel(c.ym), isMonthInProgress(c.ym, currentYm));

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <DivergingColumns
        data={changes.map((c) => ({
          label: monthShortYear(c.ym),
          value: c.change,
          inProgress: isMonthInProgress(c.ym, currentYm),
        }))}
        ariaLabel={`Monthly change in net worth. ${summary}`}
        upClassName={UP}
        downClassName={DOWN}
        xTicks={yearTicks(changes.map((c) => c.ym))}
        formatColumn={(_, i) => ({
          title: name(changes[i]),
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
          header: name(c),
          cells: [changeWords(c.change), fmt(c.net)],
        }))}
      />
    </>
  );
}

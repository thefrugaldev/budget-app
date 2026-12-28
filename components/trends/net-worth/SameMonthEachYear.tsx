"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { GroupedColumns } from "@/components/charts/GroupedColumns";
import { TRENDS_COLORS } from "@/components/trends/trends-colors";
import { useSameMonthView } from "@/hooks/useSameMonthView";
import { fmt, monthLabel } from "@/lib/budget";
import {
  ANNUALISED_GROWTH_LABEL,
  annualisedGrowthPercent,
  growthSinceAmount,
  growthSincePercent,
  isMonthInProgress,
  sameMonthPointDetail,
  sameMonthSummary,
  soFar,
} from "@/lib/trends";
import type { NetWorthPoint } from "@/types/net-worth";

const SERIES = [{ key: "net", label: "Net worth", colorClass: TRENDS_COLORS.netWorth }];

/**
 * Net worth in one month of the year against that month in earlier years
 * (#216 C3, stories 11–15), so seasonality doesn't skew the comparison. One
 * column per year, oldest on the left, reading the month and "Years back" its
 * controls keep in the URL. Beneath it, a visible table gives each year's
 * exact growth since then, as an amount and a percentage (story 15). When the
 * compared month is the one in progress, that year's column draws as "so far"
 * (#236 chunk 7).
 *
 * The year being compared stands out (#236 chunk 13, stories 32, 33): the
 * other years' columns are muted, and its tooltip says it's the month being
 * compared. The table adds compound growth per year, so a 1-year gap and a
 * 7-year gap compare fairly.
 */
export function SameMonthEachYear({ series, currentYm }: { series: NetWorthPoint[]; currentYm: string }) {
  const { comparison } = useSameMonthView(series);
  if (!comparison || series.length === 0) return null;

  const { anchorYm, rows } = comparison;
  const summary = sameMonthSummary(comparison, series[series.length - 1].ym, currentYm);
  const oldestFirst = [...rows].reverse();
  const earlier = rows.slice(1);
  const monthName = monthLabel(anchorYm).split(" ")[0];
  // The month in progress reads "so far" in the table too (#236 story 21).
  const anchor = soFar(monthLabel(anchorYm), isMonthInProgress(anchorYm, currentYm));

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <GroupedColumns
        groups={oldestFirst.map((r) => ({
          label: String(r.year),
          values: [r.net],
          inProgress: isMonthInProgress(r.ym, currentYm),
          muted: r.ym !== anchorYm,
        }))}
        series={SERIES}
        ariaLabel={`Net worth in ${monthName}, by year. ${summary}`}
        formatGroup={(_, i) => sameMonthPointDetail(oldestFirst[i], anchorYm, currentYm)}
      />
      {earlier.length > 0 && (
        <div className="mt-4">
          <h4 className="mb-1 text-sm font-medium">Growth since then, to {anchor}</h4>
          <ChartDataTable
            visible
            caption={`Growth in net worth since each earlier ${monthName}, to ${anchor}`}
            columns={["Month", "Net worth", "Growth since", "Growth %", ANNUALISED_GROWTH_LABEL]}
            rows={earlier.map((r) => ({
              key: r.ym,
              header: monthLabel(r.ym),
              cells: [fmt(r.net), growthSinceAmount(r), growthSincePercent(r), annualisedGrowthPercent(r, anchorYm)],
            }))}
          />
        </div>
      )}
    </>
  );
}

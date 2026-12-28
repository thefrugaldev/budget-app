"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { GroupedColumns } from "@/components/charts/GroupedColumns";
import { TRENDS_COLORS } from "@/components/trends/trends-colors";
import { fmt, fmtPct } from "@/lib/budget";
import { SAVINGS_RATE_LABEL, isYearInProgress, savingsRateDetail, savingsRateSummary, soFar } from "@/lib/trends";
import type { ChartSeries } from "@/types/charts";
import type { YearSavingsRate } from "@/types/trends";

const SERIES: ChartSeries[] = [{ key: "rate", label: SAVINGS_RATE_LABEL, colorClass: TRENDS_COLORS.saved }];

/** Percent axis ticks: 0.2 → "20%", 0.025 → "2.5%" (digits from the gridlines). */
const percentAxis = (v: number, digits: number) =>
  `${(v * 100).toLocaleString("en-US", { maximumFractionDigits: digits })}%`;

/**
 * Savings rate by year (#216 C10, story 24): saved ÷ gross income, the app's
 * definition (the same one Pulse and FIRE use), one column per year. A year
 * with no income recorded draws no column and says so. The summary compares
 * the latest year with the one before in percentage points; an sr-only table
 * gives each year's rate, saved and income. The year in progress draws light
 * inside a dashed outline (#236 chunk 7). Each column carries its rate
 * (#236 chunk 13, story 44), so the years read without hovering.
 */
export function SavingsRateByYear({ rows, currentYm }: { rows: YearSavingsRate[]; currentYm: string }) {
  if (rows.length === 0) return null;
  const summary = savingsRateSummary(rows);
  const inProgress = (r: YearSavingsRate) => isYearInProgress(r.year, currentYm);

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <GroupedColumns
        groups={rows.map((r) => ({ label: String(r.year), values: [r.rate], inProgress: inProgress(r) }))}
        series={SERIES}
        ariaLabel={`Savings rate by year. ${summary}`}
        formatAxis={percentAxis}
        formatLabel={fmtPct}
        formatGroup={(_, i) => savingsRateDetail(rows[i], inProgress(rows[i]))}
      />
      <ChartDataTable
        caption="Savings rate by year"
        columns={["Year", SAVINGS_RATE_LABEL, "Saved", "Gross income"]}
        rows={rows.map((r) => ({
          key: String(r.year),
          header: soFar(String(r.year), inProgress(r)),
          cells: [fmtPct(r.rate), fmt(r.saved), fmt(r.income)],
        }))}
      />
    </>
  );
}

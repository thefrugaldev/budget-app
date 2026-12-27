"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { GroupedColumns } from "@/components/charts/GroupedColumns";
import { fmt, fmtPct } from "@/lib/budget";
import { SAVINGS_RATE_LABEL, savingsRateDetail, savingsRateSummary } from "@/lib/trends";
import type { ChartSeries } from "@/types/charts";
import type { YearSavingsRate } from "@/types/trends";

const SERIES: ChartSeries[] = [{ key: "rate", label: SAVINGS_RATE_LABEL, colorClass: "text-chart-2" }];

/** Percent axis ticks: 0.2 → "20%", 0.025 → "2.5%" (digits from the gridlines). */
const percentAxis = (v: number, digits: number) =>
  `${(v * 100).toLocaleString("en-US", { maximumFractionDigits: digits })}%`;

/**
 * Savings rate by year (#216 C10, story 24): saved ÷ gross income, the app's
 * definition (the same one Pulse and FIRE use), one column per year. A year
 * with no income recorded draws no column and says so. The summary compares
 * the latest year with the one before in percentage points; an sr-only table
 * gives each year's rate, saved and income.
 */
export function SavingsRateByYear({ rows }: { rows: YearSavingsRate[] }) {
  if (rows.length === 0) return null;
  const summary = savingsRateSummary(rows);
  const latestYear = rows.at(-1)?.year;

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <GroupedColumns
        groups={rows.map((r) => ({ label: String(r.year), values: [r.rate] }))}
        series={SERIES}
        ariaLabel={`Savings rate by year. ${summary}`}
        formatAxis={percentAxis}
        formatGroup={(_, i) => savingsRateDetail(rows[i], rows[i].year === latestYear)}
      />
      <ChartDataTable
        caption="Savings rate by year"
        columns={["Year", SAVINGS_RATE_LABEL, "Saved", "Gross income"]}
        rows={rows.map((r) => ({
          key: String(r.year),
          header: r.year === latestYear ? `${r.year} so far` : String(r.year),
          cells: [fmtPct(r.rate), fmt(r.saved), fmt(r.income)],
        }))}
      />
    </>
  );
}

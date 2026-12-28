"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { GroupedColumns } from "@/components/charts/GroupedColumns";
import { TRENDS_COLORS } from "@/components/trends/trends-colors";
import { useSearchParam } from "@/hooks/useSearchParam";
import { fmt, fmtCompact } from "@/lib/budget";
import {
  FULL_YEAR_LABEL,
  TRENDS_PARAMS,
  expensesByYear,
  expensesByYearDetail,
  expensesByYearSummary,
  isYearInProgress,
  monthOfYm,
  parseMonthParam,
  soFar,
  throughSeriesLabel,
} from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";
import type { ChartSeries } from "@/types/charts";

/**
 * Expenses per year (#216 C6; stories 18, 19, 22): each year's full-year
 * spending beside its spending from January through the month the "Compare Jan
 * through" control keeps in the URL (default: the latest month), so the year
 * in progress compares like-for-like with past years. Totals come from the
 * same monthly series as Pulse (expense categories, refunds netted). A summary
 * line, the tooltip and an sr-only table give every figure in text. The year
 * in progress draws light inside a dashed outline (#236 chunk 7).
 */
export function ExpensesPerYear({ flows, currentYm }: { flows: MonthlyTrendPoint[]; currentYm: string }) {
  const [raw] = useSearchParam(TRENDS_PARAMS.through);
  const lastYm = flows.at(-1)?.ym;
  if (!lastYm) return null;

  const through = parseMonthParam(raw, monthOfYm(lastYm));
  const rows = expensesByYear(flows, through);
  const summary = expensesByYearSummary(rows, through, lastYm);
  const throughLabel = throughSeriesLabel(through);
  const series: ChartSeries[] = [
    { key: "full", label: FULL_YEAR_LABEL, colorClass: TRENDS_COLORS.spent },
    { key: "through", label: throughLabel, colorClass: TRENDS_COLORS.secondary },
  ];

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <GroupedColumns
        groups={rows.map((r) => ({
          label: String(r.year),
          values: [r.fullYear, r.throughMonth],
          inProgress: isYearInProgress(r.year, currentYm),
        }))}
        series={series}
        ariaLabel={`Expenses per year, full year and ${throughLabel}. ${summary}`}
        formatAxis={fmtCompact}
        formatGroup={(_, i) => expensesByYearDetail(rows[i], through, isYearInProgress(rows[i].year, currentYm))}
      />
      <ChartLegend series={series} className="mt-2" />
      <ChartDataTable
        caption={`Expenses per year, full year and ${throughLabel}`}
        columns={["Year", FULL_YEAR_LABEL, throughLabel]}
        rows={rows.map((r) => ({
          key: String(r.year),
          header: soFar(String(r.year), isYearInProgress(r.year, currentYm)),
          cells: [fmt(r.fullYear), fmt(r.throughMonth)],
        }))}
      />
    </>
  );
}

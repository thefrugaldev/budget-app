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
  throughReference,
  throughSpan,
} from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";
import type { ChartSeries } from "@/types/charts";

/**
 * Expenses per year (#216 C6; stories 18, 19, 22): one column per year of its
 * full-year spending (the year in progress "so far", drawn light inside a
 * dashed outline, #236 chunk 7), with a marker on each column at its spending
 * from January through the month the "Compare Jan through" control keeps in
 * the URL (default: `lastYm`, the last month with spending recorded, which
 * the control also defaults to), so the year in progress compares
 * like-for-like with past years (#236 chunk 9, stories 36, 37). When that
 * month is December the marker would equal the column, so neither it nor the
 * legend is drawn. Totals come from the same monthly series as Pulse (expense
 * categories, refunds netted). A summary line, the tooltip and an sr-only
 * table give every figure in text.
 */
export function ExpensesPerYear({
  flows,
  lastYm,
  currentYm,
}: {
  flows: MonthlyTrendPoint[];
  /** The last month with spending recorded (`trendsCoverage`), not the series' empty tail. */
  lastYm: string | undefined;
  currentYm: string;
}) {
  const [raw] = useSearchParam(TRENDS_PARAMS.through);
  const firstYm = flows[0]?.ym;
  if (!firstYm || !lastYm) return null;

  const through = parseMonthParam(raw, monthOfYm(lastYm));
  const compares = through < 12;
  const rows = expensesByYear(flows, through);
  const summary = expensesByYearSummary(rows, through, lastYm);
  const span = throughSpan(through);
  const full: ChartSeries = { key: "full", label: FULL_YEAR_LABEL, colorClass: TRENDS_COLORS.spent };
  const marker: ChartSeries = {
    key: "through",
    label: span,
    colorClass: TRENDS_COLORS.secondary,
    legendMark: "line",
  };
  const name = compares ? `Expenses per year, full year with a ${span} marker` : "Expenses per year";

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <GroupedColumns
        groups={rows.map((r) => ({
          label: String(r.year),
          values: [r.fullYear],
          inProgress: isYearInProgress(r.year, currentYm),
          reference: throughReference(r, through, firstYm, lastYm),
        }))}
        series={[full]}
        referenceClassName={marker.colorClass}
        ariaLabel={`${name}. ${summary}`}
        formatAxis={fmtCompact}
        formatGroup={(_, i) => expensesByYearDetail(rows[i], through, isYearInProgress(rows[i].year, currentYm))}
      />
      {compares && <ChartLegend series={[full, marker]} className="mt-2" />}
      <ChartDataTable
        caption={name}
        columns={compares ? ["Year", FULL_YEAR_LABEL, span] : ["Year", FULL_YEAR_LABEL]}
        rows={rows.map((r) => ({
          key: String(r.year),
          header: soFar(String(r.year), isYearInProgress(r.year, currentYm)),
          cells: compares ? [fmt(r.fullYear), fmt(r.throughMonth)] : [fmt(r.fullYear)],
        }))}
      />
    </>
  );
}

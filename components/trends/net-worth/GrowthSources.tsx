"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { StackedColumns } from "@/components/charts/StackedColumns";
import { useSearchParam } from "@/hooks/useSearchParam";
import { fmtSigned } from "@/lib/budget";
import { yearTicks } from "@/lib/charts/year-ticks";
import {
  CHANGE_LABEL,
  MARKET_LABEL,
  SAVED_LABEL,
  TRENDS_PARAMS,
  growthPeriodLabel,
  growthPeriodName,
  growthSourceDetail,
  growthSources,
  growthSourcesSummary,
  parsePeriodParam,
} from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";
import type { ChartSeries } from "@/types/charts";
import type { NetWorthPoint } from "@/types/net-worth";

const SERIES: ChartSeries[] = [
  { key: "saved", label: SAVED_LABEL, colorClass: "text-chart-2" },
  { key: "market", label: MARKET_LABEL, colorClass: "text-chart-1" },
];

/** The rule across each column that marks its net change. */
const CHANGE_SERIES: ChartSeries = { key: "change", label: CHANGE_LABEL, colorClass: "text-foreground" };

/**
 * Where net-worth growth came from (#216 C4, C5; stories 16, 17): each
 * period's net-worth change as one column split into what you saved and market
 * and other growth, for the Yearly / Monthly / Rolling 12 period in the URL
 * (`PeriodControl`). A gain stacks above zero and a loss below, a rule marks
 * the net change, and the tooltip, summary and sr-only table give every amount
 * signed in words. The split starts with budget history (2020).
 */
export function GrowthSources({
  series,
  flows,
}: {
  series: NetWorthPoint[];
  flows: MonthlyTrendPoint[];
}) {
  const [raw] = useSearchParam(TRENDS_PARAMS.period);
  const period = parsePeriodParam(raw);
  const sources = growthSources(series, flows, period);
  if (sources.length === 0) return null;

  const summary = growthSourcesSummary(sources, period);

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <StackedColumns
        groups={sources.map((s) => ({ label: growthPeriodLabel(s, period), values: [s.saved, s.market] }))}
        series={SERIES}
        ariaLabel={`Where net worth growth came from. ${summary}`}
        showTotal
        xTicks={period === "yearly" ? undefined : yearTicks(sources.map((s) => s.toYm))}
        totalLabel={CHANGE_LABEL}
        formatGroup={(_, i) => growthSourceDetail(sources[i], period)}
      />
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        <ChartLegend series={SERIES} />
        <ChartLegend mark="line" series={[CHANGE_SERIES]} />
      </div>
      <ChartDataTable
        caption="Where net worth growth came from"
        columns={["Period", SAVED_LABEL, MARKET_LABEL, CHANGE_LABEL]}
        rows={sources.map((s) => ({
          key: s.key,
          header: growthPeriodName(s, period),
          cells: [fmtSigned(s.saved), fmtSigned(s.market), fmtSigned(s.change)],
        }))}
      />
    </>
  );
}

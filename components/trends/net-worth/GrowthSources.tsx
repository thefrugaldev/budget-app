"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { StackedColumns } from "@/components/charts/StackedColumns";
import { TRENDS_COLORS } from "@/components/trends/trends-colors";
import { useSearchParam } from "@/hooks/useSearchParam";
import { useTrendsRange } from "@/hooks/useTrendsRange";
import { fmtSigned } from "@/lib/budget";
import { yearTicks } from "@/lib/charts/year-ticks";
import {
  CHANGE_LABEL,
  MARKET_LABEL,
  SAVED_LABEL,
  TRENDS_PARAMS,
  growthDefaultRange,
  growthPeriodLabel,
  growthPeriodNameSoFar,
  growthRangeOptions,
  growthRangeWindow,
  growthSourceDetail,
  growthSources,
  growthSourcesSummary,
  isMonthInProgress,
  parsePeriodParam,
} from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";
import type { ChartSeries } from "@/types/charts";
import type { NetWorthPoint } from "@/types/net-worth";

const SERIES: ChartSeries[] = [
  { key: "saved", label: SAVED_LABEL, colorClass: TRENDS_COLORS.saved },
  { key: "market", label: MARKET_LABEL, colorClass: TRENDS_COLORS.market },
];

/** The rule across each column that marks its net change. */
const CHANGE_SERIES: ChartSeries = { key: "change", label: CHANGE_LABEL, colorClass: TRENDS_COLORS.netWorth };

/**
 * Where net-worth growth came from (#216 C4, C5; stories 16, 17): each
 * period's net-worth change as one column split into what you saved and market
 * and other growth, for the Yearly / Monthly / Rolling 12 period in the URL
 * (`PeriodControl`). A gain stacks above zero and a loss below, a rule marks
 * the net change, and the tooltip, summary and sr-only table give every amount
 * signed in words. The split starts with budget history (2020).
 *
 * Monthly and Rolling 12 also take a Range from the URL (#236 chunk 6; 3Y and
 * 5Y by default), which trims the columns, summary and table; Yearly always
 * draws every year.
 *
 * The period running into the month in progress (this year, this month, or
 * the 12 months to it; #236 chunk 7) draws light inside a dashed outline and
 * says "so far" in its tooltip, table row and the summary.
 */
export function GrowthSources({
  series,
  flows,
  currentYm,
}: {
  series: NetWorthPoint[];
  flows: MonthlyTrendPoint[];
  /** The month the page renders in, "YYYY-MM": its period draws and reads "so far" (#236 chunk 7). */
  currentYm: string;
}) {
  const [raw] = useSearchParam(TRENDS_PARAMS.period);
  const period = parsePeriodParam(raw);
  const all = growthSources(series, flows, period);
  const [range] = useTrendsRange(
    TRENDS_PARAMS.growthRange,
    growthRangeOptions(all, period),
    growthDefaultRange(period),
  );
  const sources = growthRangeWindow(all, period, range);
  if (sources.length === 0) return null;

  const summary = growthSourcesSummary(sources, period, range, currentYm);

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <StackedColumns
        groups={sources.map((s) => ({
          label: growthPeriodLabel(s, period),
          values: [s.saved, s.market],
          inProgress: isMonthInProgress(s.toYm, currentYm),
        }))}
        series={SERIES}
        ariaLabel={`Where net worth growth came from. ${summary}`}
        showTotal
        xTicks={period === "yearly" ? undefined : yearTicks(sources.map((s) => s.toYm))}
        totalLabel={CHANGE_LABEL}
        formatGroup={(_, i) => growthSourceDetail(sources[i], period, currentYm)}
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
          header: growthPeriodNameSoFar(s, period, currentYm),
          cells: [fmtSigned(s.saved), fmtSigned(s.market), fmtSigned(s.change)],
        }))}
      />
    </>
  );
}

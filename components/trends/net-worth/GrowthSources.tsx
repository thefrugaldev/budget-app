"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { ChartLegend } from "@/components/charts/ChartLegend";
import { MultiLineChart } from "@/components/charts/MultiLineChart";
import { StackedColumns } from "@/components/charts/StackedColumns";
import { TRENDS_COLORS } from "@/components/trends/trends-colors";
import { useSearchParam } from "@/hooks/useSearchParam";
import { useTrendsRange } from "@/hooks/useTrendsRange";
import { fmtSigned, fmtSignedCompact } from "@/lib/budget";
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
import type { ChartSeries, LineSeries } from "@/types/charts";
import type { NetWorthPoint } from "@/types/net-worth";
import type { GrowthSource } from "@/types/trends";

const SERIES: ChartSeries[] = [
  { key: "saved", label: SAVED_LABEL, colorClass: TRENDS_COLORS.saved },
  { key: "market", label: MARKET_LABEL, colorClass: TRENDS_COLORS.market },
];

/** The dot on each column that marks its net change. */
const CHANGE_SERIES: ChartSeries = {
  key: "change",
  label: CHANGE_LABEL,
  colorClass: TRENDS_COLORS.netWorth,
  legendMark: "dot",
};

/**
 * Where net-worth growth came from (#216 C4, C5; stories 16, 17): each
 * period's net-worth change as one column split into what you saved and market
 * and other growth, for the Yearly / Monthly / Rolling 12 period in the URL
 * (`PeriodControl`). Yearly and Monthly draw each period as one column: a gain
 * stacks above zero and a loss below, and a dot marks the net change, labelled
 * with its value where the columns are wide enough (#236 chunk 10, story 34).
 * Rolling 12 draws lines instead (story 35): its windows overlap, so stacked
 * columns side by side would suggest they add up. Net change is the solid,
 * heavier line; saved and market growth explain it. The tooltip, summary and
 * sr-only table give every amount signed in words. The split starts with
 * budget history (2020).
 *
 * Monthly and Rolling 12 also take a Range from the URL (#236 chunk 6; 3Y and
 * 5Y by default), which trims the columns, summary and table; Yearly always
 * draws every year.
 *
 * The period running into the month in progress (this year, this month, or
 * the 12 months to it; #236 chunk 7) draws light inside a dashed outline (a
 * dashed last segment on the lines) and says "so far" in its tooltip, table
 * row and the summary.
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
  const ariaLabel = `Where net worth growth came from. ${summary}`;
  const xTicks = period === "yearly" ? undefined : yearTicks(sources.map((s) => s.toYm));
  const detail = (i: number) => growthSourceDetail(sources[i], period, currentYm);

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      {period === "rolling12" ? (
        <MultiLineChart
          labels={sources.map((s) => growthPeriodLabel(s, period))}
          series={rollingLines(sources, isMonthInProgress(sources[sources.length - 1].toYm, currentYm))}
          ariaLabel={ariaLabel}
          xTicks={xTicks}
          detail={detail}
        />
      ) : (
        <>
          <StackedColumns
            groups={sources.map((s) => ({
              label: growthPeriodLabel(s, period),
              values: [s.saved, s.market],
              inProgress: isMonthInProgress(s.toYm, currentYm),
            }))}
            series={SERIES}
            ariaLabel={ariaLabel}
            showTotal
            xTicks={xTicks}
            totalLabel={CHANGE_LABEL}
            formatTotal={(v) => fmtSignedCompact(v)}
            totalClassName={CHANGE_SERIES.colorClass}
            formatGroup={(_, i) => detail(i)}
          />
          <ChartLegend series={[...SERIES, CHANGE_SERIES]} className="mt-2" />
        </>
      )}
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

/**
 * Rolling 12 as lines (#236 chunk 10, story 35): net change first (solid and
 * heavier, the line the chart is about), then what you saved and market and
 * other growth, which add up to it. `inProgress` marks the last window, the
 * one running into the month in progress.
 */
function rollingLines(sources: GrowthSource[], inProgress: boolean): LineSeries[] {
  return [
    { ...CHANGE_SERIES, legendMark: undefined, values: sources.map((s) => s.change), inProgress, emphasis: true },
    { ...SERIES[0], values: sources.map((s) => s.saved), inProgress },
    { ...SERIES[1], values: sources.map((s) => s.market), inProgress },
  ];
}

"use client";

import { ChartDataTable } from "@/components/charts/ChartDataTable";
import { MultiLineChart } from "@/components/charts/MultiLineChart";
import { TRENDS_COLORS, yearTones } from "@/components/trends/trends-colors";
import { useTrendsCompare } from "@/hooks/useTrendsCompare";
import {
  MONTH_AXIS_LABELS,
  bandValue,
  leadingYearCount,
  comparedRows,
  earlierRangeLabel,
  earlierYearsBand,
  rangeStandoutSentence,
  yearLines,
  yearMonthDetail,
  yearMonthValue,
} from "@/lib/trends";
import type { YearMonthSeries } from "@/types/trends";

/**
 * One line per year across January–December (#216 C7, C8): the shared body of
 * the spending-pace and monthly-expenses charts. A summary sentence leads; the
 * newest year is the solid primary line and stops at the latest month; hover
 * or focus names the month and every year's value; and an sr-only table gives
 * the same figures by month. The month in progress ends the newest line with
 * a dashed segment and a hollow marker, and says "so far" in the tooltip and
 * table (#236 chunk 7). Every year is drawn in spending plum, the newest at
 * full strength and earlier years fading, each named at its line's end; early
 * in a year, last year is drawn at full strength too (`leadingYearCount`).
 *
 * Compare with (#236 chunk 12) decides the other years, from the shared URL
 * param, so both charts follow one choice: the last 2 years, chosen years, or
 * the earlier years' range. The range is a neutral band behind this year's
 * line (`LineBand`), named in the legend, given in the tooltip and table, and
 * the summary says in words which months fall outside it.
 */
export function YearMonthLines({
  rows: allRows,
  choosable,
  rangeYears,
  name,
  summarize,
  currentYm,
}: {
  /** Every year with data, oldest first, as `lib/trends` returns them. */
  rows: YearMonthSeries[];
  /** What Compare with offers (`compareChoices`). */
  choosable: number[];
  rangeYears: number[];
  /** What the chart shows, for its aria-label and table caption. */
  name: string;
  /** The summary sentence for the years drawn. */
  summarize: (rows: YearMonthSeries[]) => string;
  /** The month the page renders in, "YYYY-MM": its period draws and reads "so far" (#236 chunk 7). */
  currentYm: string;
}) {
  const [compare] = useTrendsCompare(choosable, rangeYears.length > 0);
  const rows = comparedRows(allRows, compare);
  if (rows.length === 0) return null;
  const band = compare.kind === "range" ? earlierYearsBand(allRows, rangeYears) : undefined;
  const lines = yearLines(rows, yearTones(rows.length, leadingYearCount(rows, currentYm)), currentYm);
  const rangeLabel = band ? earlierRangeLabel(band) : null;
  const summary = [summarize(rows), band ? rangeStandoutSentence(rows, band, currentYm) : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums">{summary}</p>
      <MultiLineChart
        labels={[...MONTH_AXIS_LABELS]}
        // Every month when they fit (short names); a phone thins them evenly.
        maxLabels={MONTH_AXIS_LABELS.length}
        series={lines}
        bands={band ? [{ key: "range", upper: band.high, lower: band.low, colorClass: TRENDS_COLORS.secondary }] : []}
        bandLegend={rangeLabel ? [{ key: "range", label: rangeLabel, colorClass: TRENDS_COLORS.secondary }] : []}
        ariaLabel={`${name}. ${summary}`}
        detail={(i) => yearMonthDetail(rows, i, currentYm, band)}
        endLabels
      />
      <ChartDataTable
        caption={name}
        columns={["Month", ...lines.map((l) => l.label), ...(rangeLabel ? [rangeLabel] : [])]}
        rows={MONTH_AXIS_LABELS.map((month, i) => ({
          key: month,
          header: month,
          cells: [
            ...lines.map((l) => {
              const v = l.values[i];
              return v === null || v === undefined ? "—" : yearMonthValue(v, Number(l.key), i, currentYm);
            }),
            ...(band ? [bandValue(band, i) ?? "—"] : []),
          ],
        }))}
      />
    </>
  );
}

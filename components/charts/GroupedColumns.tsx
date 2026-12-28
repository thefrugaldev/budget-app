"use client";

import { fmt } from "@/lib/budget";
import { groupedBand, spanRect } from "@/lib/charts/columns";
import type { AxisFormat, ChartSeries, ColumnGroup, PointDetail } from "@/types/charts";

import { ColumnPlot } from "./ColumnPlot";
import { IN_PROGRESS_COLUMN } from "./in-progress-mark";

/**
 * Side-by-side columns per group, one per series (#216 chunk 6): for example
 * each year's full-year vs. Jan–month expenses (C6), or savings rate by year
 * (C10). Values may be negative; a `null` value draws no column. Pair it with a
 * `ChartLegend` for the series names and a `ChartDataTable` for the data as text.
 *
 * By default a group's tooltip and `aria-label` list every series' value;
 * `formatGroup` replaces that when the values need domain wording. A group
 * flagged `inProgress` (the year so far) draws light inside a dashed outline
 * (#236 chunk 7).
 */
export function GroupedColumns({
  groups,
  series,
  ariaLabel,
  formatAxis,
  formatValue = fmt,
  formatGroup,
}: {
  groups: ColumnGroup[];
  /** One entry per value slot, in the same order as each group's `values`. */
  series: ChartSeries[];
  ariaLabel: string;
  formatAxis?: AxisFormat;
  /** Formats each value in the default group detail. */
  formatValue?: (value: number) => string;
  formatGroup?: (group: ColumnGroup, index: number) => PointDetail;
}) {
  const values = groups.flatMap((g) => g.values.filter((v): v is number => v !== null));
  const detail = (i: number): PointDetail =>
    formatGroup?.(groups[i], i) ?? {
      title: groups[i].label,
      detail: series
        .map((s, si) => {
          const v = groups[i].values[si];
          return `${s.label} ${v === null ? "no data" : formatValue(v)}`;
        })
        .join(" · "),
    };

  return (
    <ColumnPlot
      labels={groups.map((g) => g.label)}
      values={values}
      peaks={groups.map((g) => Math.max(0, ...g.values.filter((v): v is number => v !== null)))}
      ariaLabel={ariaLabel}
      detail={detail}
      formatAxis={formatAxis}
    >
      {(geo) => {
        const band = groupedBand(groups.length, series.length, geo.right - geo.left, geo.left);
        return groups.map((g, gi) =>
          g.values.map((v, si) => {
            if (v === null) return null;
            const r = spanRect(geo.yAt, 0, v);
            return (
              <rect
                key={`${gi}-${si}`}
                x={band.x(gi, si)}
                y={r.y}
                width={band.barWidth}
                height={r.height}
                rx={2}
                className={`fill-current ${series[si]?.colorClass ?? ""}`}
                {...(g.inProgress ? IN_PROGRESS_COLUMN : {})}
              />
            );
          }),
        );
      }}
    </ColumnPlot>
  );
}

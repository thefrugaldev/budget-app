"use client";

import { fmt } from "@/lib/budget";
import { groupedBand, referenceSpan, spanRect } from "@/lib/charts/columns";
import type { AxisFormat, ChartSeries, ColumnGroup, PointDetail } from "@/types/charts";

import { ColumnPlot } from "./ColumnPlot";
import { IN_PROGRESS_COLUMN } from "./in-progress-mark";
import { REFERENCE_HALO_WIDTH, REFERENCE_WIDTH } from "./reference-mark";

/**
 * Side-by-side columns per group, one per series (#216 chunk 6): for example
 * each year's full-year vs. Jan–month expenses (C6), or savings rate by year
 * (C10). Values may be negative; a `null` value draws no column. Pair it with a
 * `ChartLegend` for the series names and a `ChartDataTable` for the data as text.
 *
 * By default a group's tooltip and `aria-label` list every series' value;
 * `formatGroup` replaces that when the values need domain wording. A group
 * flagged `inProgress` (the year so far) draws light inside a dashed outline
 * (#236 chunk 7). A group with a `reference` value draws a short rule across
 * its columns at that level, in `referenceClassName` over a card-coloured halo
 * (#236 chunk 9); name it in the legend with a `legendMark: "line"` entry.
 */
export function GroupedColumns({
  groups,
  series,
  ariaLabel,
  formatAxis,
  formatValue = fmt,
  formatGroup,
  referenceClassName = "text-muted-foreground",
}: {
  groups: ColumnGroup[];
  /** One entry per value slot, in the same order as each group's `values`. */
  series: ChartSeries[];
  ariaLabel: string;
  formatAxis?: AxisFormat;
  /** Formats each value in the default group detail. */
  formatValue?: (value: number) => string;
  formatGroup?: (group: ColumnGroup, index: number) => PointDetail;
  /** Token text-* class for the reference markers. */
  referenceClassName?: string;
}) {
  const references = groups.map((g) => g.reference ?? null);
  const values = [
    ...groups.flatMap((g) => g.values.filter((v): v is number => v !== null)),
    ...references.filter((v): v is number => v !== null),
  ];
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
      peaks={groups.map((g, gi) =>
        Math.max(0, references[gi] ?? 0, ...g.values.filter((v): v is number => v !== null)),
      )}
      ariaLabel={ariaLabel}
      detail={detail}
      formatAxis={formatAxis}
    >
      {(geo) => {
        const band = groupedBand(groups.length, series.length, geo.right - geo.left, geo.left);
        const columns = groups.map((g, gi) =>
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
        const markers = references.map((ref, gi) => {
          if (ref === null) return null;
          const first = band.x(gi, 0);
          const last = band.x(gi, Math.max(0, series.length - 1)) + band.barWidth;
          const { x1, x2 } = referenceSpan(first, last - first);
          const y = geo.yAt(ref);
          return (
            <g key={`ref-${gi}`} aria-hidden>
              <line
                x1={x1}
                x2={x2}
                y1={y}
                y2={y}
                className="stroke-card"
                strokeWidth={REFERENCE_HALO_WIDTH}
                strokeLinecap="round"
              />
              <line
                x1={x1}
                x2={x2}
                y1={y}
                y2={y}
                className={`stroke-current ${referenceClassName}`}
                strokeWidth={REFERENCE_WIDTH}
                strokeLinecap="round"
              />
            </g>
          );
        });
        return (
          <>
            {columns}
            {markers}
          </>
        );
      }}
    </ColumnPlot>
  );
}

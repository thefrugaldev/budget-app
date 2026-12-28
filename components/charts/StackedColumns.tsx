"use client";

import { fmt } from "@/lib/budget";
import { spanRect, stackSigned } from "@/lib/charts/columns";
import type { AxisFormat, ChartSeries, ColumnGroup, PointDetail, XTick } from "@/types/charts";

import { ColumnPlot } from "./ColumnPlot";
import { IN_PROGRESS_COLUMN } from "./in-progress-mark";

/**
 * One column per group built from signed segments, one per series (#216
 * chunk 6): for example each period's net-worth change split into "what you
 * saved" and "market and other growth" (C4, C5). Positive segments stack up
 * from zero and negative ones down, so a gain and a loss in the same period
 * sit on opposite sides of the zero line (`stackSigned`).
 *
 * `showTotal` marks each group's net (the sum of its segments) with a short
 * rule across the column, since with mixed signs no segment edge shows it.
 * Pair with a `ChartLegend` and a `ChartDataTable`. A group flagged
 * `inProgress` draws each segment light inside a dashed outline (#236 chunk 7).
 */
export function StackedColumns({
  groups,
  series,
  ariaLabel,
  showTotal = false,
  totalLabel = "Total",
  formatAxis,
  formatValue = fmt,
  formatGroup,
  xTicks,
}: {
  groups: ColumnGroup[];
  /** One entry per segment, in the same order as each group's `values`. */
  series: ChartSeries[];
  ariaLabel: string;
  showTotal?: boolean;
  /** Names the total in the default group detail. */
  totalLabel?: string;
  formatAxis?: AxisFormat;
  formatValue?: (value: number) => string;
  formatGroup?: (group: ColumnGroup, index: number) => PointDetail;
  /** Year labels for a multi-year month axis (`yearTicks`); omit to stride over the labels. */
  xTicks?: XTick[];
}) {
  const stacks = groups.map((g) => stackSigned(g.values));
  const totals = groups.map((g) => g.values.reduce<number>((s, v) => s + (v ?? 0), 0));
  const ends = stacks.flatMap((st) => st.flatMap((span) => (span ? [span.from, span.to] : [])));
  const detail = (i: number): PointDetail =>
    formatGroup?.(groups[i], i) ?? {
      title: groups[i].label,
      detail: [
        ...series.map((s, si) => {
          const v = groups[i].values[si];
          return `${s.label} ${v === null ? "no data" : formatValue(v)}`;
        }),
        ...(showTotal ? [`${totalLabel} ${formatValue(totals[i])}`] : []),
      ].join(" · "),
    };

  return (
    <ColumnPlot
      labels={groups.map((g) => g.label)}
      values={ends}
      peaks={stacks.map((st) => Math.max(0, ...st.map((span) => (span ? Math.max(span.from, span.to) : 0))))}
      ariaLabel={ariaLabel}
      detail={detail}
      formatAxis={formatAxis}
      xTicks={xTicks}
    >
      {(geo) => {
        const width = Math.max(4, geo.slot * 0.6);
        return stacks.map((st, gi) => {
          const x = geo.center(gi) - width / 2;
          return (
            <g key={gi}>
              {st.map((span, si) => {
                if (!span) return null;
                const r = spanRect(geo.yAt, span.from, span.to);
                return (
                  <rect
                    key={si}
                    x={x}
                    y={r.y}
                    width={width}
                    height={r.height}
                    className={`fill-current ${series[si]?.colorClass ?? ""}`}
                    {...(groups[gi].inProgress ? IN_PROGRESS_COLUMN : {})}
                  />
                );
              })}
              {showTotal && (
                <line
                  x1={x - 3}
                  x2={x + width + 3}
                  y1={geo.yAt(totals[gi])}
                  y2={geo.yAt(totals[gi])}
                  strokeWidth={2}
                  className="stroke-foreground"
                />
              )}
            </g>
          );
        });
      }}
    </ColumnPlot>
  );
}

"use client";

import { fmt } from "@/lib/budget";
import {
  COLUMN_LABEL_ROOM,
  columnEndLabelY,
  columnLabelsFit,
  signedExtent,
  spanRect,
  stackSigned,
} from "@/lib/charts/columns";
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
 * `showTotal` marks each group's net (the sum of its segments) with a dot on
 * the column, since with mixed signs no segment edge shows it (#236 chunk 10,
 * story 34). With `formatTotal`, each dot also carries its value as a label
 * when every column is wide enough for one (`columnLabelsFit`), placed just
 * outside the column (above a gain, below a loss, or the other end when that
 * side has no room) so it always reads on the card;
 * otherwise the dots stand alone and the tooltip gives the value. The dot has
 * a card-coloured ring so it reads on any segment fill.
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
  formatTotal,
  totalClassName = "text-foreground",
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
  /** Labels each total dot with its value, when the labels fit. */
  formatTotal?: (value: number) => string;
  /** Token text-* class for the total dots and their labels. */
  totalClassName?: string;
}) {
  const stacks = groups.map((g) => stackSigned(g.values));
  const totals = groups.map((g) => g.values.reduce<number>((s, v) => s + (v ?? 0), 0));
  const edges = stacks.map((st) => st.flatMap((span) => (span ? [span.from, span.to] : [])));
  const ends = edges.flat();
  /** Each stack's [lowest, highest] edge, counting the zero line: where a value label goes. */
  const extents = edges.map(signedExtent);
  const totalLabels = showTotal && formatTotal ? totals.map(formatTotal) : null;
  const labelsFit = (slot: number) => totalLabels !== null && columnLabelsFit(slot, totalLabels);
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
      labelRoom={(slot) => (labelsFit(slot) ? COLUMN_LABEL_ROOM : 0)}
    >
      {(geo) => {
        const width = Math.max(4, geo.slot * 0.6);
        const labelled = labelsFit(geo.slot);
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
                <g className={totalClassName} aria-hidden>
                  <circle
                    cx={geo.center(gi)}
                    cy={geo.yAt(totals[gi])}
                    r={4}
                    className="fill-current stroke-card"
                    strokeWidth={2}
                  />
                  {labelled && totalLabels && (
                    <text
                      x={geo.center(gi)}
                      y={columnEndLabelY(
                        { topY: geo.yAt(extents[gi][1]), bottomY: geo.yAt(extents[gi][0]) },
                        totals[gi] >= 0 ? "above" : "below",
                        geo.top,
                        geo.bottom,
                      )}
                      textAnchor="middle"
                      className="fill-current text-xs font-medium tabular-nums"
                    >
                      {totalLabels[gi]}
                    </text>
                  )}
                </g>
              )}
            </g>
          );
        });
      }}
    </ColumnPlot>
  );
}


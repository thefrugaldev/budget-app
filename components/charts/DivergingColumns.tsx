"use client";

import { fmt } from "@/lib/budget";
import { direction, directionLabel, spanRect } from "@/lib/charts/columns";
import type { AxisFormat, PointDetail, SignedColumn, XTick } from "@/types/charts";

import { ColumnPlot } from "./ColumnPlot";
import { IN_PROGRESS_COLUMN } from "./in-progress-mark";

/**
 * One signed column per period, up from the zero line for a gain and down for
 * a loss (#216 chunk 6): for example the monthly change in net worth (C2).
 *
 * Up and down never rest on color alone. The column's side of the zero line
 * shows the direction, and every tooltip, `aria-label` and default detail
 * says it in words ("Up $1,200", "Down $300"). The colors are the caller's
 * choice of tokens, defaulting to the identity chart tones rather than signal
 * colors, which mean progress against a target.
 *
 * A column flagged `inProgress` (the month so far) is drawn light inside a
 * dashed outline, so it isn't read as a finished month (#236 chunk 7).
 */
export function DivergingColumns({
  data,
  ariaLabel,
  upClassName = "text-chart-2",
  downClassName = "text-chart-3",
  formatAxis,
  formatValue = fmt,
  formatColumn,
  xTicks,
}: {
  data: SignedColumn[];
  ariaLabel: string;
  /** Token text-* class for gains. */
  upClassName?: string;
  /** Token text-* class for losses. */
  downClassName?: string;
  formatAxis?: AxisFormat;
  /** Formats the change's magnitude in the default detail. */
  formatValue?: (value: number) => string;
  formatColumn?: (column: SignedColumn, index: number) => PointDetail;
  /** Year labels for a multi-year month axis (`yearTicks`); omit to stride over the labels. */
  xTicks?: XTick[];
}) {
  const detail = (i: number): PointDetail => {
    const c = data[i];
    if (formatColumn) return formatColumn(c, i);
    const dir = direction(c.value);
    return {
      title: c.label,
      detail: dir === "flat" ? directionLabel(dir) : `${directionLabel(dir)} ${formatValue(Math.abs(c.value))}`,
    };
  };

  return (
    <ColumnPlot
      labels={data.map((c) => c.label)}
      values={data.map((c) => c.value)}
      peaks={data.map((c) => Math.max(0, c.value))}
      ariaLabel={ariaLabel}
      detail={detail}
      formatAxis={formatAxis}
      xTicks={xTicks}
    >
      {(geo) => {
        const width = Math.max(2, geo.slot * 0.7);
        return data.map((c, i) => {
          const dir = direction(c.value);
          if (dir === "flat") return null;
          const r = spanRect(geo.yAt, 0, c.value);
          return (
            <rect
              key={i}
              x={geo.center(i) - width / 2}
              y={r.y}
              width={width}
              height={r.height}
              rx={Math.min(2, width / 4)}
              className={`fill-current ${dir === "up" ? upClassName : downClassName}`}
              {...(c.inProgress ? IN_PROGRESS_COLUMN : {})}
            />
          );
        });
      }}
    </ColumnPlot>
  );
}

"use client";

import { fmtCompact } from "@/lib/budget";
import { areaPath, linePath, splitLastSegment } from "@/lib/charts/path";
import type { AxisFormat, PointDetail, XTick } from "@/types/charts";

import { IN_PROGRESS_DASH } from "./in-progress-mark";
import { LinePlot } from "./LinePlot";

/**
 * Shared single-series line/area chart (#109 chunk 4, deepened in chunk 9), the
 * primitive the Net Worth trajectory draws from. It draws one value series as a
 * polyline (optionally filled to the baseline) with a marker on the latest
 * point, inside the shared `LinePlot` frame (axis, gridlines, x labels,
 * hover/focus, tooltip). For several series over the same x slots, use
 * `MultiLineChart`, which draws into the same frame.
 *
 * When `formatPoint` is supplied every vertex becomes a hoverable,
 * keyboard-focusable point that reveals that period's figures; the caller
 * decides what a point says, so the primitive stays domain-agnostic. Focus is
 * shown by the frame's active guide plus an enlarged marker.
 *
 * When the last point is flagged `inProgress` (the month so far, #236 chunk
 * 7), the segment into it is dashed and its marker hollow, so the part-month
 * doesn't read as a finished value. Only the last point's flag is drawn.
 */
export type LinePoint = { label: string; value: number; inProgress?: boolean };

export function LineChart({
  points,
  ariaLabel,
  area = false,
  baseline = "zero",
  className = "text-primary",
  formatAxis = fmtCompact,
  formatPoint,
  xTicks,
}: {
  points: LinePoint[];
  /** Names the chart for screen readers (`role="img"`). Required — never unlabeled. */
  ariaLabel: string;
  /** Fill the region between the line and the baseline. */
  area?: boolean;
  /** `"zero"` anchors the axis at zero; `"fit"` hugs the data's own range. */
  baseline?: "zero" | "fit";
  /** Sets the line/area color via `currentColor`; a token text-* class. */
  className?: string;
  /** Compact value format for the axis gutter. */
  formatAxis?: AxisFormat;
  /** When set, each vertex becomes an interactive point revealing this content. */
  formatPoint?: (point: LinePoint, index: number, points: LinePoint[]) => PointDetail;
  /** Year labels for a multi-year month axis (`yearTicks`); omit to stride over the labels. */
  xTicks?: XTick[];
}) {
  if (points.length === 0) return null;

  return (
    <LinePlot
      labels={points.map((p) => p.label)}
      values={points.map((p) => p.value)}
      ariaLabel={ariaLabel}
      baseline={baseline}
      className={className}
      formatAxis={formatAxis}
      xTicks={xTicks}
      detail={formatPoint ? (i) => formatPoint(points[i], i, points) : undefined}
      anchor={(i) => points[i].value}
    >
      {(g, active) => {
        const coords = points.map((p, i) => ({ x: g.xAt(i), y: g.yAt(p.value) }));
        const last = coords[coords.length - 1];
        const soFar = points[points.length - 1].inProgress === true;
        const split = soFar ? splitLastSegment(coords) : null;
        const settled = split?.last ? (split.settled as typeof coords) : coords;
        return (
          <>
            {area && (
              <path d={areaPath(coords, g.floorY)} fill="currentColor" fillOpacity={0.1} stroke="none" />
            )}
            <path d={linePath(settled)} fill="none" stroke="currentColor" strokeWidth={2} />
            {split?.last && (
              <path
                d={linePath(split.last)}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeDasharray={IN_PROGRESS_DASH}
                strokeLinecap="round"
              />
            )}
            <circle
              cx={last.x}
              cy={last.y}
              r={3.5}
              className={soFar ? "fill-card stroke-current" : "fill-current"}
              strokeWidth={soFar ? 2 : undefined}
            />
            {active !== null && (
              <circle cx={coords[active].x} cy={coords[active].y} r={5} className="fill-current" />
            )}
          </>
        );
      }}
    </LinePlot>
  );
}

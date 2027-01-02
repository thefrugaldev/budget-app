"use client";

import { useState, type ReactNode } from "react";

import { useElementWidth } from "@/hooks/useElementWidth";
import { fmtCompact } from "@/lib/budget";
import { signedExtent } from "@/lib/charts/columns";
import { AXIS_FONT_PX, DEFAULT_PLOT_WIDTH, gutterWidth, labelBudget, plotHeight } from "@/lib/charts/frame";
import { axisDigits, bandScale, clampLabelX, extentScale, labelStride, niceScale } from "@/lib/charts/scale";
import { fitTicks } from "@/lib/charts/year-ticks";
import { pointAriaLabel } from "@/lib/charts/point-label";
import { tooltipHeight, tooltipPlacement } from "@/lib/charts/tooltip-placement";
import type { AxisFormat, ColumnGeometry, PointDetail, XTick } from "@/types/charts";

import { ChartTooltip } from "./ChartTooltip";
import { ValueGridlines } from "./ValueGridlines";

const PAD = { r: 14, t: 14, b: 30 };

/**
 * The shared frame every column chart draws into (#216 chunk 6): a signed
 * value axis with labelled gridlines, the zero line columns grow from, sparse
 * x labels, and per-group hover/focus with a tooltip. It draws no marks
 * itself. `children` receives the plot geometry and returns the columns, so
 * grouped, stacked and diverging charts compose from one frame instead of one
 * configurable mega-chart (AGENTS.md "Charts compose from shared primitives").
 *
 * - **Domain.** `values` is every value the marks will reach (stack ends
 *   included); the axis always contains zero and is nice-rounded.
 * - **Tooltip.** Floats beside the active group, level with the plot's top,
 *   or docks below a narrow plot (`tooltipPlacement`, #267).
 * - **Size.** It draws at its measured width (#236 chunk 3), one SVG unit per
 *   CSS pixel, so axis text stays 12px on a phone; height, the value gutter and
 *   how many x labels fit follow from that width (`lib/charts/frame`). Until
 *   it's measured it draws at the default width, scaled, as before.
 * - **X labels.** By default a stride of the groups' own `labels`. A caller
 *   whose groups are months over several years passes `xTicks` (`yearTicks`,
 *   #236 chunk 4) instead, thinned and placed by `fitTicks` under each column.
 * - **A11y.** The SVG is a labelled `role="img"`. Each group's full-height hit
 *   band is a focusable control whose `aria-label` is `detail(i)`, so keyboard
 *   and screen-reader users reach every value. Pair the chart with a
 *   `ChartDataTable`. Hover and focus reveal without motion.
 */
export function ColumnPlot({
  labels,
  values,
  ariaLabel,
  detail,
  formatAxis = fmtCompact,
  xTicks,
  labelRoom,
  children,
}: {
  /** One x label per group, left to right. */
  labels: string[];
  /** Every value the marks reach, for the axis domain. */
  values: number[];
  /** Names the chart for screen readers. Required: never unlabeled. */
  ariaLabel: string;
  /** What group `i` says on hover/focus: tooltip and `aria-label`. */
  detail: (i: number) => PointDetail;
  /** Compact value format for the axis gutter. */
  formatAxis?: AxisFormat;
  /** Candidate labels to draw instead of striding over `labels` (e.g. `yearTicks`). Empty or omitted: stride. */
  xTicks?: XTick[];
  /**
   * Px to keep clear above and below the value range for labels on the marks,
   * given each group's slot width (so a chart too narrow for its labels can
   * reserve none). The axis then spans the rest; `geometry.top`/`bottom` still
   * give the full plot edges the labels may reach.
   */
  labelRoom?: (slot: number) => number;
  children: (geometry: ColumnGeometry) => ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [frameRef, measured] = useElementWidth<HTMLDivElement>();
  if (labels.length === 0) return null;

  const [lo, hi] = signedExtent(values);
  const { niceMin, niceMax, ticks } = niceScale(lo, hi, 4);
  const W = measured ?? DEFAULT_PLOT_WIDTH;
  const H = plotHeight(W);
  const digits = axisDigits(ticks, formatAxis);
  const padL = gutterWidth(ticks.map((t) => formatAxis(t, digits)));
  const innerW = W - padL - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const band = bandScale(labels.length, innerW, padL);
  const room = Math.max(0, Math.min(labelRoom?.(band.slot) ?? 0, innerH / 4));
  const yScale = extentScale(niceMin, niceMax, innerH - 2 * room);
  const yAt = (v: number) => PAD.t + room + yScale.y(v);
  const geometry: ColumnGeometry = {
    center: band.center,
    slot: band.slot,
    yAt,
    top: PAD.t,
    bottom: PAD.t + innerH,
    left: padL,
    right: padL + innerW,
  };
  const showLabel = labelStride(labels.length, Math.min(8, labelBudget(innerW, labels, { edgeAnchored: false })));

  const activeDetail = active !== null ? detail(active) : null;

  return (
    <div ref={frameRef} className="relative touch-manipulation">
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
        <ValueGridlines
          ticks={ticks}
          left={geometry.left}
          right={geometry.right}
          labelX={padL - 8}
          yAt={yAt}
          format={formatAxis}
          labelClassName="text-xs"
        />

        {/* Active group highlight, behind the marks. */}
        {active !== null && (
          <rect
            x={band.center(active) - band.slot / 2}
            y={PAD.t}
            width={band.slot}
            height={innerH}
            className="fill-muted-foreground/10"
          />
        )}

        {children(geometry)}

        {/* The zero line columns grow from, drawn over the marks' bases. */}
        <line
          x1={geometry.left}
          x2={geometry.right}
          y1={yAt(0)}
          y2={yAt(0)}
          className="stroke-muted-foreground/60"
        />

        {xTicks && xTicks.length > 0
          ? fitTicks(xTicks, band.center, W).map((t) => (
              <text
                key={"tick" + t.index}
                x={t.x}
                y={H - 9}
                textAnchor="middle"
                className="fill-muted-foreground text-xs"
              >
                {t.label}
              </text>
            ))
          : labels.map((label, i) =>
              showLabel(i) ? (
                <text
                  key={label + i}
                  x={clampLabelX(band.center(i), label, W, AXIS_FONT_PX)}
                  y={H - 9}
                  textAnchor="middle"
                  className="fill-muted-foreground text-xs"
                >
                  {label}
                </text>
              ) : null,
            )}

        {labels.map((label, i) => {
          const d = detail(i);
          return (
            <rect
              key={"hit" + label + i}
              x={band.center(i) - band.slot / 2}
              y={PAD.t}
              width={band.slot}
              height={innerH}
              fill="transparent"
              tabIndex={0}
              role="button"
              aria-label={pointAriaLabel(d)}
              className="cursor-pointer outline-none focus-visible:stroke-2 focus-visible:stroke-ring"
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive((a) => (a === i ? null : a))}
              onFocus={() => setActive(i)}
              onBlur={() => setActive((a) => (a === i ? null : a))}
              onKeyDown={(e) => {
                if (e.key === "Escape") setActive(null);
              }}
            />
          );
        })}
      </svg>

      {activeDetail && active !== null && (
        <ChartTooltip
          placement={tooltipPlacement({
            x: band.center(active),
            top: geometry.top,
            left: geometry.left,
            right: geometry.right,
            width: W,
            bottom: H,
            height: tooltipHeight(activeDetail),
          })}
          viewWidth={W}
          viewHeight={H}
          detail={activeDetail}
        />
      )}
    </div>
  );
}

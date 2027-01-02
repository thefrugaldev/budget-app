"use client";

import { useState, type ReactNode } from "react";

import { useElementWidth } from "@/hooks/useElementWidth";
import { fmtCompact } from "@/lib/budget";
import { DEFAULT_PLOT_WIDTH, gutterWidth, labelBudget, plotHeight } from "@/lib/charts/frame";
import { axisDigits, extentScale, labelStride, niceScale, spreadX } from "@/lib/charts/scale";
import { pointAriaLabel } from "@/lib/charts/point-label";
import { tooltipHeight, tooltipPlacement } from "@/lib/charts/tooltip-placement";
import { fitTicks } from "@/lib/charts/year-ticks";
import type { AxisFormat, LineGeometry, PointDetail, XTick } from "@/types/charts";

import { ChartTooltip } from "./ChartTooltip";
import { ValueGridlines } from "./ValueGridlines";

const PAD = { r: 14, t: 14, b: 30 };

/**
 * The shared frame every line chart draws into (#216 chunk 7, lifted out of
 * `LineChart`): a value axis with labelled gridlines, x slots spread across the
 * full width, sparse x labels, and per-slot hover/focus with a tooltip. It
 * draws no lines itself. `children` receives the plot geometry and the active
 * slot and returns the marks, so the single-series `LineChart` and the
 * `MultiLineChart` compose from one frame (AGENTS.md "Charts compose from
 * shared primitives"), mirroring `ColumnPlot` for columns.
 *
 * - **Domain.** `values` is every value the marks reach. `"zero"` folds zero in
 *   (honest magnitude); `"fit"` hugs the data so a large, slowly moving series
 *   shows its trend. A domain that crosses zero dashes the zero gridline.
 * - **Interaction.** Only when `detail` is set: each slot gets a focusable hit
 *   band whose `aria-label` is `detail(i)`, and the tooltip floats beside the
 *   slot's guide or docks below a narrow plot (`tooltipPlacement`, #267).
 * - **Size.** It draws at its measured width (#236 chunk 3), one SVG unit per
 *   CSS pixel, so axis text stays 12px on a phone; height, the value gutter and
 *   how many x labels fit follow from that width (`lib/charts/frame`). Until
 *   it's measured it draws at the default width, scaled, as before.
 * - **X labels.** By default a stride of the slots' own `labels`. A caller
 *   whose axis spans several years passes `xTicks` (`yearTicks`, #236 chunk 4)
 *   instead: each is thinned and placed by `fitTicks`, centered on its slot.
 * - **A11y.** The SVG is a labelled `role="img"`; the tooltip is `aria-hidden`
 *   because the hit bands and the caller's data table already carry its text.
 *   The reveal has no motion, so there is nothing for reduced motion to disable.
 */
export function LinePlot({
  labels,
  values,
  ariaLabel,
  baseline = "zero",
  className,
  formatAxis = fmtCompact,
  maxLabels = 7,
  xTicks,
  detail,
  endRoom = 0,
  children,
}: {
  /** One x label per slot, left to right. */
  labels: string[];
  /** Every value the marks reach, for the axis domain. */
  values: number[];
  /** Names the chart for screen readers. Required: never unlabeled. */
  ariaLabel: string;
  /** `"zero"` anchors the axis at zero; `"fit"` hugs the data's own range. */
  baseline?: "zero" | "fit";
  /** A token text-* class on the SVG; marks may draw in `currentColor`. */
  className?: string;
  /** Compact value format for the axis gutter. */
  formatAxis?: AxisFormat;
  /** At most about how many x labels to show; fewer when the width can't fit them. */
  maxLabels?: number;
  /** Candidate labels to draw instead of striding over `labels` (e.g. `yearTicks`). Empty or omitted: stride. */
  xTicks?: XTick[];
  /** What slot `i` says on hover/focus. Omit for a non-interactive chart. */
  detail?: (i: number) => PointDetail;
  /** Extra right margin, for labels drawn past the last slot (`MultiLineChart` `endLabels`). */
  endRoom?: number;
  children: (geometry: LineGeometry, active: number | null) => ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [frameRef, measured] = useElementWidth<HTMLDivElement>();
  if (labels.length === 0 || values.length === 0) return null;

  const dataMin = values.reduce((m, v) => Math.min(m, v), values[0]);
  const dataMax = values.reduce((m, v) => Math.max(m, v), values[0]);
  const lo = baseline === "zero" ? Math.min(0, dataMin) : dataMin;
  const hi = baseline === "zero" ? Math.max(0, dataMax) : dataMax;
  const { niceMin, niceMax, ticks } = niceScale(lo, hi, 4);

  const W = measured ?? DEFAULT_PLOT_WIDTH;
  const H = plotHeight(W);
  const digits = axisDigits(ticks, formatAxis);
  const padL = gutterWidth(ticks.map((t) => formatAxis(t, digits)));
  const innerW = W - padL - PAD.r - endRoom;
  const innerH = H - PAD.t - PAD.b;

  const yScale = extentScale(niceMin, niceMax, innerH);
  const x = spreadX(labels.length, innerW, padL);
  const geometry: LineGeometry = {
    xAt: x.at,
    yAt: (v) => PAD.t + yScale.y(v),
    floorY: PAD.t + yScale.y(niceMin),
    top: PAD.t,
    bottom: PAD.t + innerH,
    left: padL,
    right: padL + innerW,
  };

  const last = labels.length - 1;
  const showLabel = labelStride(labels.length, Math.min(maxLabels, labelBudget(innerW, labels)));
  // Half-gap on each side so a slot's hit band reaches its neighbours; a lone
  // slot owns the whole width.
  const gap = labels.length > 1 ? innerW / (labels.length - 1) : innerW;
  const edgeAlign = (i: number) =>
    i === 0 && last > 0 ? "start" : i === last && last > 0 ? "end" : "middle";

  const activeDetail = detail && active !== null ? detail(active) : null;

  return (
    <div ref={frameRef} className="relative touch-manipulation">
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={ariaLabel}>
        <ValueGridlines
          ticks={ticks}
          left={geometry.left}
          right={geometry.right}
          labelX={padL - 8}
          yAt={geometry.yAt}
          format={formatAxis}
          zeroTick={niceMin < 0 && niceMax > 0}
          labelClassName="text-xs"
        />

        {/* Active guide, behind the marks. */}
        {active !== null && (
          <line
            x1={geometry.xAt(active)}
            x2={geometry.xAt(active)}
            y1={geometry.top}
            y2={geometry.bottom}
            className="stroke-muted-foreground/40"
          />
        )}

        {children(geometry, active)}

        {xTicks && xTicks.length > 0
          ? fitTicks(xTicks, geometry.xAt, W).map((t) => (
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
                  x={geometry.xAt(i)}
                  y={H - 9}
                  textAnchor={edgeAlign(i)}
                  className="fill-muted-foreground text-xs"
                >
                  {label}
                </text>
              ) : null,
            )}

        {detail &&
          labels.map((label, i) => {
            const cx = geometry.xAt(i);
            const bandX = Math.max(geometry.left, cx - gap / 2);
            const bandW = Math.min(geometry.right, cx + gap / 2) - bandX;
            const d = detail(i);
            return (
              <rect
                key={"hit" + label + i}
                x={bandX}
                y={geometry.top}
                width={bandW}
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
            x: geometry.xAt(active),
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

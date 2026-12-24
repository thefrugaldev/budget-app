"use client";

import { useState, type ReactNode } from "react";

import { fmtCompact } from "@/lib/budget";
import { signedExtent } from "@/lib/charts/columns";
import { bandScale, clampLabelX, extentScale, labelStride, niceScale } from "@/lib/charts/scale";
import { pointAriaLabel } from "@/lib/charts/point-label";
import type { ColumnGeometry, PointDetail } from "@/types/charts";

import { ChartTooltip } from "./ChartTooltip";
import { ValueGridlines } from "./ValueGridlines";

const W = 680;
const H = 200;
const PAD = { l: 52, r: 14, t: 14, b: 26 };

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
 * - **Tooltip.** Sits above `peaks[i]`, the value at the top of group `i`'s marks.
 * - **A11y.** The SVG is a labelled `role="img"`. Each group's full-height hit
 *   band is a focusable control whose `aria-label` is `detail(i)`, so keyboard
 *   and screen-reader users reach every value. Pair the chart with a
 *   `ChartDataTable`. Hover and focus reveal without motion.
 */
export function ColumnPlot({
  labels,
  values,
  peaks,
  ariaLabel,
  detail,
  formatAxis = fmtCompact,
  children,
}: {
  /** One x label per group, left to right. */
  labels: string[];
  /** Every value the marks reach, for the axis domain. */
  values: number[];
  /** The value at the top of each group's marks, for the tooltip position. */
  peaks: number[];
  /** Names the chart for screen readers. Required: never unlabeled. */
  ariaLabel: string;
  /** What group `i` says on hover/focus: tooltip and `aria-label`. */
  detail: (i: number) => PointDetail;
  /** Compact value format for the axis gutter. */
  formatAxis?: (value: number) => string;
  children: (geometry: ColumnGeometry) => ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  if (labels.length === 0) return null;

  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const [lo, hi] = signedExtent(values);
  const { niceMin, niceMax, ticks } = niceScale(lo, hi, 4);
  const yScale = extentScale(niceMin, niceMax, innerH);
  const yAt = (v: number) => PAD.t + yScale.y(v);
  const band = bandScale(labels.length, innerW, PAD.l);
  const geometry: ColumnGeometry = {
    center: band.center,
    slot: band.slot,
    yAt,
    left: PAD.l,
    right: PAD.l + innerW,
  };
  const showLabel = labelStride(labels.length, 8);
  const last = labels.length - 1;

  return (
    <div className="relative touch-manipulation">
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
        <ValueGridlines
          ticks={ticks}
          left={geometry.left}
          right={geometry.right}
          labelX={PAD.l - 8}
          yAt={yAt}
          format={formatAxis}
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

        {labels.map((label, i) =>
          showLabel(i) ? (
            <text
              key={label + i}
              x={clampLabelX(band.center(i), label, W)}
              y={H - 7}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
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

      {active !== null && (
        <ChartTooltip
          x={band.center(active)}
          y={yAt(Math.max(0, peaks[active] ?? 0))}
          viewWidth={W}
          viewHeight={H}
          align={active === 0 && last > 0 ? "start" : active === last && last > 0 ? "end" : "middle"}
          detail={detail(active)}
        />
      )}
    </div>
  );
}

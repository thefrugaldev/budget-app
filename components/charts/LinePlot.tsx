"use client";

import { useState, type ReactNode } from "react";

import { fmtCompact } from "@/lib/budget";
import { extentScale, labelStride, niceScale, spreadX } from "@/lib/charts/scale";
import { pointAriaLabel } from "@/lib/charts/point-label";
import type { LineGeometry, PointDetail } from "@/types/charts";

import { ChartTooltip } from "./ChartTooltip";
import { ValueGridlines } from "./ValueGridlines";

const W = 680;
const H = 200;
const PAD = { l: 52, r: 14, t: 14, b: 26 };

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
 *   band whose `aria-label` is `detail(i)`, and the tooltip sits above
 *   `anchor(i)` (the topmost value in that slot; `null` pins it to the top).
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
  detail,
  anchor,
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
  formatAxis?: (value: number) => string;
  /** About how many x labels to show before thinning them. */
  maxLabels?: number;
  /** What slot `i` says on hover/focus. Omit for a non-interactive chart. */
  detail?: (i: number) => PointDetail;
  /** The value the tooltip for slot `i` sits above. */
  anchor?: (i: number) => number | null;
  children: (geometry: LineGeometry, active: number | null) => ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  if (labels.length === 0 || values.length === 0) return null;

  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;

  const dataMin = values.reduce((m, v) => Math.min(m, v), values[0]);
  const dataMax = values.reduce((m, v) => Math.max(m, v), values[0]);
  const lo = baseline === "zero" ? Math.min(0, dataMin) : dataMin;
  const hi = baseline === "zero" ? Math.max(0, dataMax) : dataMax;
  const { niceMin, niceMax, ticks } = niceScale(lo, hi, 4);

  const yScale = extentScale(niceMin, niceMax, innerH);
  const x = spreadX(labels.length, innerW, PAD.l);
  const geometry: LineGeometry = {
    xAt: x.at,
    yAt: (v) => PAD.t + yScale.y(v),
    floorY: PAD.t + yScale.y(niceMin),
    top: PAD.t,
    bottom: PAD.t + innerH,
    left: PAD.l,
    right: PAD.l + innerW,
  };

  const last = labels.length - 1;
  const showLabel = labelStride(labels.length, maxLabels);
  // Half-gap on each side so a slot's hit band reaches its neighbours; a lone
  // slot owns the whole width.
  const gap = labels.length > 1 ? innerW / (labels.length - 1) : innerW;
  const edgeAlign = (i: number) =>
    i === 0 && last > 0 ? "start" : i === last && last > 0 ? "end" : "middle";

  return (
    <div className="relative touch-manipulation">
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={ariaLabel}>
        <ValueGridlines
          ticks={ticks}
          left={geometry.left}
          right={geometry.right}
          labelX={PAD.l - 8}
          yAt={geometry.yAt}
          format={formatAxis}
          zeroTick={niceMin < 0 && niceMax > 0}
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

        {labels.map((label, i) =>
          showLabel(i) ? (
            <text
              key={label + i}
              x={geometry.xAt(i)}
              y={H - 7}
              textAnchor={edgeAlign(i)}
              className="fill-muted-foreground text-[10px]"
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

      {detail && active !== null && (
        <ChartTooltip
          x={geometry.xAt(active)}
          y={(() => {
            const v = anchor?.(active);
            return v === null || v === undefined ? geometry.top : geometry.yAt(v);
          })()}
          viewWidth={W}
          viewHeight={H}
          align={edgeAlign(active)}
          detail={detail(active)}
        />
      )}
    </div>
  );
}

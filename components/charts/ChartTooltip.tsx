import { TOOLTIP_GAP } from "@/lib/charts/tooltip-placement";
import { cn } from "@/lib/utils";
import type { PointDetail, TooltipPlacement } from "@/types/charts";

import { ChartTooltipRows } from "./ChartTooltipRows";

/**
 * The visual tooltip for a chart's active point, shared by the line and column
 * plots. Render it inside the plot's `relative` wrapper, after (not inside)
 * the `<svg>`.
 *
 * - **Placement** comes from `tooltipPlacement` (#267): floating beside the
 *   active slot's guide, level with the plot's top, positioned in the
 *   wrapper's percentage space from viewBox units (the SVG fills the wrapper,
 *   so they map linearly), or docked below the plot in the page flow on a
 *   narrow chart.
 * - **Text detail** (`detail`) shows as lines under the title, as before.
 * - **Table rows** (`rows`, #267) show as a grid instead: line sample, name,
 *   recorded/carried dot, value and note in aligned columns. No row wraps; a
 *   long name is cut with an ellipsis so the columns stay aligned. Values are
 *   tabular and in the medium weight, notes smaller and muted, so the eye reads
 *   name, then value, then note. `subtitle` sits beside the title, and
 *   `footer` is a last row below a rule.
 *
 * `aria-hidden`: the same text already reaches assistive tech through each
 * point's `aria-label` (`pointAriaLabel`) and the caller's data table.
 */
export function ChartTooltip({
  placement,
  viewWidth,
  viewHeight,
  detail,
}: {
  placement: TooltipPlacement;
  /** The SVG's viewBox size. */
  viewWidth: number;
  viewHeight: number;
  detail: PointDetail;
}) {
  const box = "rounded-lg bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md ring-1 ring-border";
  const body = (
    <>
      <div className="flex items-baseline justify-between gap-3 whitespace-nowrap">
        <p className="min-w-0 truncate font-medium tabular-nums">{detail.title}</p>
        {detail.subtitle && <p className="shrink-0 text-muted-foreground">{detail.subtitle}</p>}
      </div>
      {detail.rows ? (
        <ChartTooltipRows rows={detail.rows} footer={detail.footer} />
      ) : (
        detail.detail && (
          <p className={cn("mt-0.5 whitespace-pre-line tabular-nums", detail.detailClassName ?? "text-muted-foreground")}>
            {detail.detail}
          </p>
        )
      )}
    </>
  );

  if (placement.mode === "dock") {
    return (
      <div aria-hidden className={cn("mt-2", box)}>
        {body}
      </div>
    );
  }

  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute z-10 w-max", box)}
      style={{
        left: `${(placement.x / viewWidth) * 100}%`,
        top: `${(placement.y / viewHeight) * 100}%`,
        maxWidth: `${(placement.maxWidth / viewWidth) * 100}%`,
        transform:
          placement.side === "left" ? `translateX(calc(-100% - ${TOOLTIP_GAP}px))` : `translateX(${TOOLTIP_GAP}px)`,
      }}
    >
      {body}
    </div>
  );
}

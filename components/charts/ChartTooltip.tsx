import { cn } from "@/lib/utils";
import type { PointDetail } from "@/types/charts";

/**
 * The visual tooltip for a chart's active point, shared by `LineChart` and the
 * column charts. Render it inside the chart's `relative` wrapper, beside (not
 * inside) the `<svg>`.
 *
 * It's positioned in the wrapper's percentage space from viewBox coordinates:
 * the SVG fills the wrapper, so viewBox units map linearly. It sits above the
 * point. `align` anchors it inward at the plot edges so a first or last tooltip
 * doesn't clip.
 *
 * `aria-hidden`: the same text already reaches assistive tech through each
 * point's `aria-label` and the caller's data table.
 */
export function ChartTooltip({
  x,
  y,
  viewWidth,
  viewHeight,
  align = "middle",
  detail,
}: {
  /** Point position in viewBox units. */
  x: number;
  y: number;
  /** The SVG's viewBox size. */
  viewWidth: number;
  viewHeight: number;
  align?: "start" | "middle" | "end";
  detail: PointDetail;
}) {
  const translateX = align === "start" ? "0" : align === "end" ? "-100%" : "-50%";
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-10 text-popover-foreground",
        "w-max max-w-64 rounded-lg bg-popover px-2.5 py-1.5 text-xs shadow-md ring-1 ring-border",
      )}
      style={{
        left: `${(x / viewWidth) * 100}%`,
        top: `${(y / viewHeight) * 100}%`,
        transform: `translate(${translateX}, calc(-100% - 10px))`,
      }}
    >
      <p className="font-medium tabular-nums">{detail.title}</p>
      {detail.detail && (
        <p className={cn("mt-0.5 whitespace-pre-line tabular-nums", detail.detailClassName ?? "text-muted-foreground")}>
          {detail.detail}
        </p>
      )}
    </div>
  );
}

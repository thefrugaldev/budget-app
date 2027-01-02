import type { TooltipPlacement } from "@/types/charts";

/** Space between the active slot's guide and a floating tooltip. */
export const TOOLTIP_GAP = 10;
/** Closest a floating tooltip may come to the chart's edge. */
export const TOOLTIP_EDGE = 4;
/** Widest a floating tooltip grows, however much room there is. */
export const TOOLTIP_MAX_WIDTH = 352;
/** Charts narrower than this dock the tooltip below the plot. */
export const DOCK_BELOW_WIDTH = 480;

/**
 * Where the tooltip for the active slot goes (#267). It floats beside the
 * slot's guide rather than above the highest mark, so a long readout (a row
 * per series) stays level with the plot instead of rising past the card, its
 * controls and the sticky nav:
 *
 * - right of the guide in the plot's left half, left of it in the right half,
 *   so it always takes the wider side;
 * - its top level with the plot's top;
 * - `maxWidth` is the room on that side (less the gap and an edge margin), up
 *   to `TOOLTIP_MAX_WIDTH`, so it never runs off the chart.
 *
 * A chart narrower than `DOCK_BELOW_WIDTH` (a phone) has no side wide enough,
 * so the tooltip docks below the plot instead. All in viewBox units, which are
 * CSS pixels once the plot is measured. Pure.
 */
export function tooltipPlacement({
  x,
  top,
  left,
  right,
  width,
}: {
  /** The active slot's x. */
  x: number;
  /** The plot area's top, left and right. */
  top: number;
  left: number;
  right: number;
  /** The whole chart's width. */
  width: number;
}): TooltipPlacement {
  if (width < DOCK_BELOW_WIDTH) return { mode: "dock" };
  const side = x > (left + right) / 2 ? "left" : "right";
  const room = side === "right" ? width - x : x;
  return {
    mode: "float",
    side,
    x,
    y: top,
    maxWidth: Math.max(0, Math.min(TOOLTIP_MAX_WIDTH, room - TOOLTIP_GAP - TOOLTIP_EDGE)),
  };
}

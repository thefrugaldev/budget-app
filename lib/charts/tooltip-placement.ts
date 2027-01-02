import type { PointDetail, TooltipPlacement } from "@/types/charts";

/** Space between the active slot's guide and a floating tooltip. */
export const TOOLTIP_GAP = 10;
/** Closest a floating tooltip may come to the chart's edge. */
export const TOOLTIP_EDGE = 4;
/** Widest a floating tooltip grows, however much room there is. */
export const TOOLTIP_MAX_WIDTH = 352;
/** Charts narrower than this dock the tooltip below the plot. */
export const DOCK_BELOW_WIDTH = 480;

// The tooltip's box, in CSS pixels, matching `ChartTooltip`'s classes:
// 6px padding top and bottom, 16px text lines (text-xs), a 2px gap before a
// text detail, a 4px gap before rows, 2px between rows, and a footer set
// below a 5px rule with a row gap either side.
const BOX_PAD = 12;
const LINE = 16;
const DETAIL_GAP = 2;
const ROWS_GAP = 4;
const ROW_GAP = 2;
const FOOTER_RULE = 5;

/**
 * About how tall the tooltip for `detail` draws (#267), from its line and row
 * count, so placement can tell whether it fits beside the plot without
 * measuring the DOM. Within a pixel or two of the rendered box. Pure.
 */
export function tooltipHeight(detail: PointDetail): number {
  const header = BOX_PAD + LINE;
  if (detail.rows) {
    const n = detail.rows.length + (detail.footer ? 1 : 0);
    if (n === 0) return header;
    const rule = detail.footer ? FOOTER_RULE + ROW_GAP : 0;
    return header + ROWS_GAP + n * LINE + (n - 1) * ROW_GAP + rule;
  }
  if (!detail.detail) return header;
  return header + DETAIL_GAP + detail.detail.split("\n").length * LINE;
}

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
 * It docks below the plot instead when it can't float: on a chart narrower
 * than `DOCK_BELOW_WIDTH` (a phone), where no side is wide enough, or when it
 * is taller (`height`, from `tooltipHeight`) than the room from the plot's
 * top to the chart's `bottom`, so a long table never runs over the axis labels
 * into the legend. All in viewBox units, which are CSS pixels once the plot is
 * measured. Pure.
 */
export function tooltipPlacement({
  x,
  top,
  left,
  right,
  width,
  bottom,
  height,
}: {
  /** The active slot's x. */
  x: number;
  /** The plot area's top, left and right. */
  top: number;
  left: number;
  right: number;
  /** The whole chart's width, and its bottom (the SVG's height, x labels included). */
  width: number;
  bottom: number;
  /** The tooltip's height (`tooltipHeight`). */
  height: number;
}): TooltipPlacement {
  if (width < DOCK_BELOW_WIDTH || top + height > bottom) return { mode: "dock" };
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

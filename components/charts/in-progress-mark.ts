/**
 * How the chart primitives draw a period still in progress (#236 chunk 7), so
 * a part-month or part-year reads as unfinished by shape, not color alone
 * (story 22). Presentation-only SVG attributes, shared by the column and line
 * charts so every chart says it the same way:
 *
 *   - a column keeps a light fill of its own color inside a dashed outline;
 *   - a line's last segment is dashed and its end marker hollow.
 */

/** Attributes for an in-progress column `<rect>` drawn in `currentColor`. */
export const IN_PROGRESS_COLUMN = {
  fillOpacity: 0.25,
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeDasharray: "3 2",
} as const;

/** `stroke-dasharray` for the segment into a line's in-progress last point. */
export const IN_PROGRESS_DASH = "2 4";

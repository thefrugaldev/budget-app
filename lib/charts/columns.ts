/**
 * Pure column-chart geometry (#216 chunk 6): the pieces grouped, stacked and
 * diverging columns share, on top of {@link ./scale}. Columns here are
 * **signed**: they grow up from the zero line for positive values and down
 * from it for negative ones, so they place against a signed `extentScale`
 * rather than the 0..max `linearScale` the Pulse bars use. No React, no DOM.
 */

/**
 * Splits each of `groupCount` equal slots across `extentPx` (from `startPx`)
 * into `seriesCount` side-by-side bars.
 *
 * - `outerGap` is the fraction of each slot left empty around its group, so
 *   neighbouring groups read apart.
 * - `innerGap` is the gap between bars in a group, as a fraction of one bar.
 *
 * `x(g, s)` is the left edge of series `s`'s bar in group `g`; `center(g)` is
 * the group's mid-x, for its label and hit band. Counts are floored at 1 so
 * an empty dataset can't divide by zero.
 */
export function groupedBand(
  groupCount: number,
  seriesCount: number,
  extentPx: number,
  startPx = 0,
  { outerGap = 0.3, innerGap = 0.15 }: { outerGap?: number; innerGap?: number } = {},
) {
  const slot = extentPx / Math.max(1, groupCount);
  const series = Math.max(1, seriesCount);
  const groupWidth = slot * (1 - outerGap);
  const barWidth = groupWidth / (series + innerGap * (series - 1));
  const center = (g: number) => startPx + slot * g + slot / 2;
  return {
    slot,
    barWidth,
    center,
    x: (g: number, s: number) => center(g) - groupWidth / 2 + s * barWidth * (1 + innerGap),
  };
}

/**
 * The rect between two values on a top-down y scale (`y(max) < y(min)`, as
 * `extentScale` gives): its top edge and height, whichever value is higher.
 * A column from 0 to `v` is `spanRect(y, 0, v)` for either sign of `v`.
 */
export function spanRect(
  y: (value: number) => number,
  from: number,
  to: number,
): { y: number; height: number } {
  const a = y(from);
  const b = y(to);
  return { y: Math.min(a, b), height: Math.abs(a - b) };
}

/**
 * The horizontal extent of a reference marker drawn across one column (#236
 * chunk 9): the column's own width plus `overhang` px on each side (charts
 * draw at their real width, so viewBox units are pixels), so the ends sit on
 * the card and read against it whatever the column's fill. Returns `{ x1, x2 }`
 * for an SVG `<line>`.
 */
export function referenceSpan(
  barX: number,
  barWidth: number,
  overhang = 6,
): { x1: number; x2: number } {
  const extra = Math.max(0, overhang);
  return { x1: barX - extra, x2: barX + barWidth + extra };
}

/**
 * Stacks signed values from zero: positives pile upward and negatives
 * downward, each from the end of the last segment of its own sign. So a +3
 * "saved" segment and a −1 "market" segment sit on opposite sides of the zero
 * line rather than overlapping. Returns one `{ from, to }` span per value, in
 * input order. A `null` value takes up no space.
 */
export function stackSigned(values: (number | null)[]): ({ from: number; to: number } | null)[] {
  let up = 0;
  let down = 0;
  return values.map((v) => {
    if (v === null) return null;
    if (v >= 0) {
      const span = { from: up, to: up + v };
      up += v;
      return span;
    }
    const span = { from: down, to: down + v };
    down += v;
    return span;
  });
}

/**
 * The signed `[min, max]` a set of column values needs, always including zero
 * (columns grow from the zero line). An empty set gives `[0, 0]`; `niceScale`
 * widens that to a sane band.
 */
export function signedExtent(values: number[]): [number, number] {
  let min = 0;
  let max = 0;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return [min, max];
}

/** Which way a change went: drawn above or below the zero line, and said in words. */
export type Direction = "up" | "down" | "flat";

/** The direction of a signed change. Sub-cent values count as flat. */
export function direction(value: number): Direction {
  if (Math.round(value * 100) === 0) return "flat";
  return value > 0 ? "up" : "down";
}

/**
 * The word for a {@link Direction}, so up/down never rests on color alone
 * (AGENTS.md accessibility baseline).
 */
export function directionLabel(d: Direction): string {
  return d === "up" ? "Up" : d === "down" ? "Down" : "No change";
}

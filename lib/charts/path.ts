/**
 * SVG path builders for line/area marks (#109 chunk 4), the path-string half of
 * the shared chart geometry — {@link ./scale} maps values to the pixel points,
 * these serialize those points into `d` attributes. Pure and SSR-safe; the
 * Net Worth trajectory and the FIRE projection both draw from them.
 */

type Point = { x: number; y: number };

// Two decimals keeps `d` attributes tidy without visibly moving a mark.
const round = (n: number): number => Math.round(n * 100) / 100;

/** A polyline through the points as an SVG path (`"M … L … L …"`); `""` when empty. */
export function linePath(points: readonly Point[]): string {
  return points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${round(p.x)} ${round(p.y)}`)
    .join(" ");
}

/**
 * The filled area between the polyline and a horizontal `baselineY` (usually the
 * zero line or the axis bottom): the line, then down to the baseline and back,
 * closed. `""` when empty. The baseline is passed in — not assumed to be the
 * chart bottom — so the fill can sit against zero when a series goes negative.
 */
export function areaPath(points: readonly Point[], baselineY: number): string {
  if (points.length === 0) return "";
  const first = points[0];
  const last = points[points.length - 1];
  return `${linePath(points)} L ${round(last.x)} ${round(baselineY)} L ${round(first.x)} ${round(baselineY)} Z`;
}

/**
 * A polyline with gaps: `null` entries break the line, so a series with missing
 * values (a month that hasn't happened yet) stops there and resumes at the next
 * value instead of dropping to zero. Each defined run becomes its own `M … L …`
 * subpath; a lone value between gaps is a bare `M`, so the caller should mark
 * it (it has no length to stroke). `""` when nothing is defined.
 */
export function gappedLinePath(points: readonly (Point | null)[]): string {
  const runs: Point[][] = [];
  let run: Point[] = [];
  for (const p of points) {
    if (p) {
      run.push(p);
    } else if (run.length > 0) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length > 0) runs.push(run);
  return runs.map(linePath).join(" ");
}

/**
 * A line split before its last defined point, for a series whose last value
 * is a period still in progress (#236 chunk 7): `settled` is every point but
 * that one (nulls kept, for `gappedLinePath`), and `last` is the segment into
 * it, drawn dashed by the caller. `last` is `null` when there's no defined
 * point just before it to join, so a lone point stays a marker only.
 */
export function splitLastSegment(points: readonly (Point | null)[]): {
  settled: (Point | null)[];
  last: [Point, Point] | null;
} {
  const end = points.findLastIndex((p) => p !== null);
  if (end < 0) return { settled: [...points], last: null };
  const before = end > 0 ? points[end - 1] : null;
  return { settled: points.slice(0, end), last: before ? [before, points[end] as Point] : null };
}

// Stroke patterns that tell lines apart by shape, not color alone: solid,
// dashed, dotted, dash-dot. Cycles past four series.
const DASHES = [undefined, "6 4", "1.5 3.5", "8 3 1.5 3"] as const;

/** The `stroke-dasharray` for the `index`th series of a multi-line chart (`undefined` = solid). */
export function seriesDash(index: number): string | undefined {
  return DASHES[index % DASHES.length];
}

/**
 * A closed area between two polylines over the same x positions (#236 chunk
 * 11): along `upper` left to right, then back along `lower` right to left.
 * `""` with fewer than two points on either side.
 */
export function bandPath(upper: readonly Point[], lower: readonly Point[]): string {
  if (upper.length < 2 || lower.length < 2) return "";
  return `${linePath(upper)} ${linePath([...lower].reverse()).replace(/^M/, "L")} Z`;
}

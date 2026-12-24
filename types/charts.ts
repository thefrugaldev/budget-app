/**
 * Shared shapes for the app-level chart primitives in `components/charts`
 * (geometry lives in `lib/charts`). Domain-agnostic: callers map their own
 * data onto these and decide what each point says.
 */

/**
 * What a hovered or focused point reveals: the tooltip text, which is also the
 * point's `aria-label`. `detailClassName` lets the caller tone the detail line
 * (e.g. a signal token); the primitive doesn't decide what "good" means.
 */
export type PointDetail = { title: string; detail?: string; detailClassName?: string };

/**
 * One series in a multi-series chart. `colorClass` is a token text-* class
 * (e.g. `text-chart-1`); marks draw in `currentColor`, and the legend shows the
 * same color beside the `label`, so a series is always named, never color alone.
 */
export type ChartSeries = { key: string; label: string; colorClass: string };

/** One x-axis group of a column chart: a label and one value per series (`null` = no value). */
export type ColumnGroup = { label: string; values: (number | null)[] };

/** One column of a diverging (up/down) chart. */
export type SignedColumn = { label: string; value: number };

/**
 * The plot geometry `ColumnPlot` hands its marks: where each group sits and how
 * a value maps to y. Marks are drawn in viewBox units.
 */
export type ColumnGeometry = {
  /** Mid-x of group `i`. */
  center: (i: number) => number;
  /** Width of one group's slot. */
  slot: number;
  /** Value → y. Top of the plot is the domain max. */
  yAt: (value: number) => number;
  /** Left and right edges of the plot area. */
  left: number;
  right: number;
};

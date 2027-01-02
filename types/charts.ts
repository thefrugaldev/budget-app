/**
 * Shared shapes for the app-level chart primitives in `components/charts`
 * (geometry lives in `lib/charts`). Domain-agnostic: callers map their own
 * data onto these and decide what each point says.
 */

/**
 * One row of a table tooltip (#267): a series' name, its value, and an
 * optional short note (a change, "first", "from Mar"). `sample` draws the
 * series' line beside the name so the row matches its line; `marker` is a
 * filled (recorded) or hollow (carried) dot, the same marks a line chart
 * draws. `emphasis` sets the row in the foreground weight (a total).
 */
export type PointDetailRow = {
  key: string;
  label: string;
  value: string;
  note?: string;
  sample?: { colorClass: string; dash?: string };
  marker?: "recorded" | "carried";
  emphasis?: boolean;
};

/**
 * What a hovered or focused point reveals: the tooltip text, which is also the
 * point's `aria-label`. `detailClassName` lets the caller tone the detail line
 * (e.g. a signal token); the primitive doesn't decide what "good" means.
 * `detail` may hold several lines (`"\n"`): the tooltip shows each on its own
 * line, and `pointAriaLabel` joins them with commas.
 *
 * `rows` (#267) makes it a table instead: one aligned, non-wrapping row per
 * series, with `subtitle` beside the title (a note shared by every row, such
 * as "vs Oct") and `footer` as a last, set-apart row (a total). When `rows`
 * is set, `detail` isn't shown.
 */
export type PointDetail = {
  title: string;
  detail?: string;
  detailClassName?: string;
  subtitle?: string;
  rows?: PointDetailRow[];
  footer?: PointDetailRow;
};

/**
 * Where a chart's tooltip goes (`tooltipPlacement`, #267): floating beside the
 * active slot's guide, on the side with more room, aligned to the plot's top
 * (`x`, `y` and `maxWidth` in the plot's viewBox units), or docked below the
 * plot in the page flow when the chart is too narrow to float one beside it.
 */
export type TooltipPlacement =
  | { mode: "float"; side: "left" | "right"; x: number; y: number; maxWidth: number }
  | { mode: "dock" };

/**
 * A legend sample: a filled swatch (columns), a stroke (lines, rules), a dot
 * (point markers) or a light swatch (a shaded band, #236 chunk 11).
 */
export type LegendMark = "swatch" | "line" | "dot" | "area";

/**
 * One series in a multi-series chart. `colorClass` is a token text-* class
 * (e.g. `text-chart-1`); marks draw in `currentColor`, and the legend shows the
 * same color beside the `label`, so a series is always named, never color alone.
 */
export type ChartSeries = {
  key: string;
  label: string;
  colorClass: string;
  /** Line charts: a `stroke-dasharray`, so lines also differ by shape. Omit for solid. */
  dash?: string;
  /**
   * The legend sample for this entry, overriding the legend's own `mark`: for
   * example a column chart's reference marker shows as a stroke, not a swatch.
   */
  legendMark?: LegendMark;
};

/**
 * Formats a value-axis tick. `digits` is the most fraction digits the label may
 * show: the gridlines pass the fewest that print every tick exactly (#236), so a
 * $50K step on a $1.4M axis reads "$1.45M", not a second "$1.5M". A formatter
 * whose labels are always exact can ignore it.
 */
export type AxisFormat = (value: number, digits: number) => string;

/**
 * One line of a multi-series line chart: one value per x slot (`null` = no
 * value, the line breaks). `inProgress` says its last value is a period still
 * in progress (#236 chunk 7): the segment into it is dashed and its marker
 * hollow.
 */
export type LineSeries = ChartSeries & {
  values: (number | null)[];
  inProgress?: boolean;
  /** Draws the line heavier, for the series the chart is about (#236 chunk 10). */
  emphasis?: boolean;
  /**
   * Slots that get a dot, one flag per value (#263): for example the months an
   * account was actually recorded, so a line with a few points still reads as
   * points. The last value always gets its marker either way.
   */
  markers?: boolean[];
};

/**
 * The shaded area between two line series (#236 chunk 11): `upper` and
 * `lower` give one value per slot (`null` breaks the band). `colorClass` tones
 * the band where `upper` is on top; `flippedColorClass`, where `lower` is
 * (defaults to `colorClass`). The tone is never the only cue: the caller says
 * which is ahead in words, in the tooltip and summary.
 */
export type LineBand = {
  key: string;
  upper: (number | null)[];
  lower: (number | null)[];
  colorClass: string;
  flippedColorClass?: string;
};

/**
 * One stretch of a band (`bandRuns`): points at fractional slot index `t`, and
 * whether `lower` is on top there.
 */
export type BandRun = { flipped: boolean; points: { t: number; upper: number; lower: number }[] };

/**
 * One x-axis group of a column chart: a label and one value per series (`null`
 * = no value). `inProgress` draws its columns as "so far" (#236 chunk 7).
 * `reference` draws a marker across the group's columns at that value (#236
 * chunk 9), for a comparison level such as a year's Jan–through-month total;
 * `null` or omitted draws none. `muted` draws it faint beside the groups that
 * aren't (#236 chunk 13).
 */
export type ColumnGroup = {
  label: string;
  values: (number | null)[];
  inProgress?: boolean;
  reference?: number | null;
  /**
   * Draws the group's columns faint, so an unmuted group stands out (#236
   * chunk 13): the year being compared in Same month each year. Emphasis
   * only; the caller names the highlighted group in words too.
   */
  muted?: boolean;
};

/** One column of a diverging (up/down) chart; `inProgress` draws it as "so far". */
export type SignedColumn = { label: string; value: number; inProgress?: boolean };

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
  /** Top and bottom edges of the plot area, so a label beside a mark can stay inside it. */
  top: number;
  bottom: number;
  /** Left and right edges of the plot area. */
  left: number;
  right: number;
};

/**
 * The plot geometry `LinePlot` hands its marks: where each x slot sits and how
 * a value maps to y. Marks are drawn in viewBox units.
 */
export type LineGeometry = {
  /** x of slot `i`; slots span the full plot width. */
  xAt: (i: number) => number;
  /** Value → y. Top of the plot is the domain max. */
  yAt: (value: number) => number;
  /** y of the domain floor: where an area fill closes. */
  floorY: number;
  /** Plot edges. */
  top: number;
  bottom: number;
  left: number;
  right: number;
};

/**
 * A candidate x-axis label at slot `index`, for a frame's `xTicks`: the frame
 * thins and places these instead of striding over every slot's own label.
 */
export type XTick = { index: number; label: string };

/** An `XTick` the frame will draw, centered at `x` (viewBox units). */
export type PlacedTick = XTick & { x: number };

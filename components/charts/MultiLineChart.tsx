"use client";

import { fmt, fmtCompact } from "@/lib/budget";
import { spreadLabels } from "@/lib/charts/end-labels";
import { gappedLinePath, linePath, seriesDash, splitLastSegment } from "@/lib/charts/path";
import type {
  AxisFormat,
  ChartSeries,
  LineBand as LineBandSpec,
  LineGeometry,
  LineSeries,
  PointDetail,
  XTick,
} from "@/types/charts";

import { ChartLegend } from "./ChartLegend";
import { IN_PROGRESS_DASH } from "./in-progress-mark";
import { LineBand } from "./LineBand";
import { LinePlot } from "./LinePlot";

/**
 * Several value series over the same x slots (#216 chunk 7): this year against
 * prior years month by month (C7, C8), or expenses against savings (C9). Draws
 * into the shared `LinePlot` frame, like the single-series `LineChart`.
 *
 * - **Series identity is never color alone.** Each line also gets its own dash
 *   pattern (solid, dashed, dotted, dash-dot, from `seriesDash` unless the
 *   series sets `dash`), the legend names it beside a matching stroke sample,
 *   and the tooltip and point labels name every series in text.
 * - **Missing values break the line.** A `null` (a month that hasn't happened
 *   yet) ends the line there rather than dropping it to zero; each series' last
 *   value gets a marker, so a line that stops early still reads as finished.
 * - **A period in progress** (#236 chunk 7): a series flagged `inProgress` has
 *   the segment into its last value drawn finely dashed and that marker
 *   hollow, so the part-month reads as "so far" by shape.
 * - **Emphasis.** A series flagged `emphasis` draws heavier: the one the
 *   chart is about, when the others explain it (#236 chunk 10).
 * - **Bands** (#236 chunk 11): each of `bands` shades the area between two
 *   value sets behind the lines (`LineBand`), such as the gap between two
 *   series or a low-to-high range. Its values count toward the axis domain.
 *   `bandLegend` adds light swatch entries naming what each tone means.
 * - **End labels** (`endLabels`): each line is named at its last point, in
 *   muted text (small text needs 4.5:1, which a faded line tone may not
 *   reach), so the reader needn't match lines to the legend. Labels of lines
 *   ending at the same slot are spread apart (`spreadLabels`), and the frame
 *   reserves room past the last slot for them.
 * - **Hover/focus** reveals every series' value for that slot. Pass `detail` to
 *   override the default wording: one "Series $value" line per series.
 */
export function MultiLineChart({
  labels,
  series,
  ariaLabel,
  baseline = "zero",
  formatAxis = fmtCompact,
  formatValue = fmt,
  maxLabels,
  xTicks,
  detail,
  bands = [],
  bandLegend = [],
  endLabels = false,
}: {
  /** One x label per slot, left to right. */
  labels: string[];
  /** The lines, each with one value per slot. Listed in legend order. */
  series: LineSeries[];
  /** Names the chart for screen readers. Required: never unlabeled. */
  ariaLabel: string;
  baseline?: "zero" | "fit";
  formatAxis?: AxisFormat;
  /** Full value format for the default tooltip. */
  formatValue?: (value: number) => string;
  /** About how many x labels to show before thinning them. */
  maxLabels?: number;
  /** Year labels for a multi-year month axis (`yearTicks`); omit to stride over the labels. */
  xTicks?: XTick[];
  /** What slot `i` says on hover/focus. Defaults to every series' value. */
  detail?: (i: number) => PointDetail;
  /** Shaded areas drawn behind the lines. */
  bands?: LineBandSpec[];
  /** Legend entries for the band tones, shown after the series as swatches. */
  bandLegend?: ChartSeries[];
  /** Name each line at its last point. */
  endLabels?: boolean;
}) {
  const styled = series.map((s, i) => ({ ...s, dash: s.dash ?? seriesDash(i) }));
  const values = [
    ...styled.flatMap((s) => s.values),
    ...bands.flatMap((b) => [...b.upper, ...b.lower]),
  ].filter((v): v is number => v !== null && v !== undefined);
  if (labels.length === 0 || values.length === 0) return null;

  const defaultDetail = (i: number): PointDetail => {
    const parts = styled.flatMap((s) => {
      const v = s.values[i];
      return v === null || v === undefined ? [] : [`${s.label} ${formatValue(v)}`];
    });
    return { title: labels[i], detail: parts.length > 0 ? parts.join("\n") : "No data" };
  };
  const anchor = (i: number) => {
    const at = styled.flatMap((s) => (s.values[i] === null || s.values[i] === undefined ? [] : [s.values[i] as number]));
    return at.length > 0 ? Math.max(...at) : null;
  };

  // Room past the last slot for the longest label (about 6.5px a character at
  // the 11px label size, plus the gap from the marker).
  const endRoom = endLabels ? END_LABEL_GAP + Math.max(...styled.map((s) => s.label.length)) * 6.5 : 0;

  return (
    <div>
      <LinePlot
        endRoom={endRoom}
        labels={labels}
        values={values}
        ariaLabel={ariaLabel}
        baseline={baseline}
        formatAxis={formatAxis}
        maxLabels={maxLabels}
        xTicks={xTicks}
        detail={detail ?? defaultDetail}
        anchor={anchor}
      >
        {(g, active) => [
          ...bands.map((b) => <LineBand key={"band-" + b.key} band={b} geometry={g} />),
          ...styled.map((s) => {
            const coords = s.values.map((v, i) =>
              v === null || v === undefined ? null : { x: g.xAt(i), y: g.yAt(v) },
            );
            const lastIndex = coords.findLastIndex((c) => c !== null);
            const lastPoint = lastIndex >= 0 ? coords[lastIndex] : null;
            const activePoint = active !== null ? coords[active] : null;
            const split = s.inProgress ? splitLastSegment(coords) : null;
            return (
              <g key={s.key} className={s.colorClass}>
                <path
                  d={gappedLinePath(split?.last ? split.settled : coords)}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={s.emphasis ? 3 : 2}
                  strokeDasharray={s.dash}
                  strokeLinecap="round"
                />
                {split?.last && (
                  <path
                    d={linePath(split.last)}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={s.emphasis ? 3 : 2}
                    strokeDasharray={IN_PROGRESS_DASH}
                    strokeLinecap="round"
                  />
                )}
                {lastPoint && (
                  <circle
                    cx={lastPoint.x}
                    cy={lastPoint.y}
                    r={3}
                    className={s.inProgress ? "fill-card stroke-current" : "fill-current"}
                    strokeWidth={s.inProgress ? 2 : undefined}
                  />
                )}
                {activePoint && (
                  <circle cx={activePoint.x} cy={activePoint.y} r={4.5} className="fill-current" />
                )}
              </g>
            );
          }),
          ...(endLabels ? [<EndLabels key="end-labels" series={styled} geometry={g} />] : []),
        ]}
      </LinePlot>
      <ChartLegend
        series={[...styled, ...bandLegend.map((b) => ({ ...b, legendMark: b.legendMark ?? ("area" as const) }))]}
        mark="line"
        className="mt-2"
      />
    </div>
  );
}

/** Gap between a line's last marker and its end label. */
const END_LABEL_GAP = 8;
/** Closest two end labels may sit, centre to centre. */
const END_LABEL_MIN_GAP = 13;

/**
 * Each line's name just right of its last point. Lines ending at the same
 * slot have their labels spread apart so they never overlap. Internal to
 * `MultiLineChart`; the SVG is a labelled image, so these are visual only.
 */
function EndLabels({ series, geometry: g }: { series: LineSeries[]; geometry: LineGeometry }) {
  const ends = series.flatMap((s) => {
    const i = s.values.findLastIndex((v) => v !== null && v !== undefined);
    return i < 0 ? [] : [{ key: s.key, label: s.label, i, y: g.yAt(s.values[i] as number) }];
  });
  const bySlot = Map.groupBy(ends, (e) => e.i);
  return (
    <g aria-hidden>
      {[...bySlot.entries()].flatMap(([i, group]) => {
        const ys = spreadLabels(group.map((e) => e.y), END_LABEL_MIN_GAP, g.top, g.bottom);
        return group.map((e, k) => (
          <text
            key={"end-" + e.key}
            x={g.xAt(i) + END_LABEL_GAP}
            y={ys[k]}
            dominantBaseline="middle"
            className="fill-muted-foreground text-[11px] tabular-nums"
          >
            {e.label}
          </text>
        ));
      })}
    </g>
  );
}

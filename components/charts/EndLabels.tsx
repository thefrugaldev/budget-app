import { placeEndLabels } from "@/lib/charts/end-labels";
import type { LineGeometry, LineSeries } from "@/types/charts";

/** Gap between a line's last marker and its end label. */
export const END_LABEL_GAP = 8;
/** Closest two end labels may sit, centre to centre. */
export const END_LABEL_MIN_GAP = 13;
/** About how wide one character of an end label is, at the 11px label size. */
export const END_LABEL_CHAR_WIDTH = 6.5;

/**
 * Each line's name just right of its last point (`MultiLineChart`
 * `endLabels`). Labels that would overlap, whether their lines end at the
 * same slot or a slot or two apart, are spread apart (`placeEndLabels`). Each
 * label has a halo in the card colour so it stays legible where it sits over
 * another line. The SVG is a labelled image, so these are visual only.
 */
export function EndLabels({ series, geometry: g }: { series: LineSeries[]; geometry: LineGeometry }) {
  const ends = series.flatMap((s) => {
    const i = s.values.findLastIndex((v) => v !== null && v !== undefined);
    return i < 0
      ? []
      : [
          {
            key: s.key,
            label: s.label,
            x: g.xAt(i) + END_LABEL_GAP,
            width: s.label.length * END_LABEL_CHAR_WIDTH,
            y: g.yAt(s.values[i] as number),
          },
        ];
  });
  const ys = placeEndLabels(ends, END_LABEL_MIN_GAP, g.top, g.bottom);
  return (
    <g aria-hidden>
      {ends.map((e, k) => (
        <text
          key={"end-" + e.key}
          x={e.x}
          y={ys[k]}
          dominantBaseline="middle"
          stroke="var(--card)"
          strokeWidth={3}
          strokeLinejoin="round"
          paintOrder="stroke"
          className="fill-muted-foreground text-[11px] tabular-nums"
        >
          {e.label}
        </text>
      ))}
    </g>
  );
}

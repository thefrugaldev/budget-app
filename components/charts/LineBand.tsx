import { bandRuns } from "@/lib/charts/band";
import { bandPath } from "@/lib/charts/path";
import type { LineBand as LineBandSpec, LineGeometry } from "@/types/charts";

/** How strongly a band is shaded: enough to read as an area, light enough that lines and gridlines stay clear on it. */
const BAND_OPACITY = 0.18;

/**
 * The shared band layer for line charts (#236 chunk 11): shades the area
 * between a band's `upper` and `lower` values inside a `LinePlot`, behind the
 * lines. Each run (`bandRuns`) takes `colorClass`, or `flippedColorClass`
 * where `lower` is on top, so a gap that changes hands changes tone at the
 * crossing. Decorative: the tone is never the only cue, so the caller says
 * which is ahead in its tooltip and summary.
 */
export function LineBand({ band, geometry }: { band: LineBandSpec; geometry: LineGeometry }) {
  const runs = bandRuns(band.upper, band.lower);
  return (
    <g aria-hidden>
      {runs.map((run) => {
        const x = (t: number) => geometry.xAt(t);
        const d = bandPath(
          run.points.map((p) => ({ x: x(p.t), y: geometry.yAt(p.upper) })),
          run.points.map((p) => ({ x: x(p.t), y: geometry.yAt(p.lower) })),
        );
        const tone = run.flipped ? (band.flippedColorClass ?? band.colorClass) : band.colorClass;
        return (
          <path
            key={`${band.key}-${run.points[0].t}`}
            d={d}
            className={`${tone} fill-current`}
            fillOpacity={BAND_OPACITY}
          />
        );
      })}
    </g>
  );
}

/**
 * The shaded area between two series over the same x slots (#236 chunk 11):
 * the gap between Saved and Spent, or (chunk 12) earlier years' low-to-high
 * range. Pure and SSR-safe; `LineBand` draws the runs this returns with
 * `bandPath` ({@link ./path}).
 *
 * The band is split into runs wherever either series has no value (the band
 * breaks there, like the lines do) and wherever the two cross, so each run
 * can be toned by which series is on top. A crossing between two slots is
 * placed where the straight segments meet, at a fractional slot index `t`, so
 * adjacent runs share that point and the shading never overlaps or leaves a
 * sliver.
 */

import type { BandRun } from "@/types/charts";

type Value = number | null | undefined;

const defined = (v: Value): v is number => v !== null && v !== undefined;

/**
 * Runs of the band between `upper` and `lower` (one value per slot). A run is
 * `flipped` where `lower` is above `upper`. Points where the two are equal
 * join whichever run they touch. Runs shorter than two points have no area
 * and are left out.
 */
export function bandRuns(upper: readonly Value[], lower: readonly Value[]): BandRun[] {
  const runs: BandRun[] = [];
  let points: BandRun["points"] = [];
  let flipped: boolean | null = null;
  let prev: { i: number; upper: number; lower: number } | null = null;

  const close = () => {
    if (points.length >= 2) runs.push({ flipped: flipped ?? false, points });
    points = [];
    flipped = null;
  };

  const count = Math.min(upper.length, lower.length);
  for (let i = 0; i < count; i++) {
    const u = upper[i];
    const l = lower[i];
    if (!defined(u) || !defined(l)) {
      close();
      prev = null;
      continue;
    }
    const diff = u - l;
    const side = diff > 0 ? false : diff < 0 ? true : null;
    if (side !== null && flipped !== null && side !== flipped && prev) {
      // The series cross between `prev` and here: end this run where they meet.
      const d0 = prev.upper - prev.lower;
      const f = d0 / (d0 - diff);
      const at = prev.upper + (u - prev.upper) * f;
      const cross = { t: prev.i + f, upper: at, lower: at };
      points.push(cross);
      close();
      points.push(cross);
    }
    if (side !== null && flipped === null) flipped = side;
    points.push({ t: i, upper: u, lower: l });
    prev = { i, upper: u, lower: l };
  }
  close();
  return runs;
}

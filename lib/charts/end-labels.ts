/**
 * Spread label positions along one axis so none sit closer than `minGap`,
 * keeping each as near its target as possible. Used to place a label at the
 * end of each line (`MultiLineChart` `endLabels`), where lines often finish
 * near one another. Returns the positions in the input's order. Pure.
 *
 * Labels keep their order along the axis: a pass downward pushes each label
 * clear of the one above, then, if the last overflows `max`, a pass upward
 * pulls them back. Positions stay inside `[min, max]` whenever the labels fit
 * there (`(n - 1) * minGap <= max - min`). When they can't, they stack from
 * `min` at `minGap` apart and the last ones run past `max`: overlap is worse
 * than spilling into the margin.
 */
export function spreadLabels(targets: number[], minGap: number, min: number, max: number): number[] {
  const order = targets.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y || a.i - b.i);
  const ys = order.map((o) => Math.min(Math.max(o.y, min), max));
  for (let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k], ys[k - 1] + minGap);
  if (ys.length > 0 && ys[ys.length - 1] > max) {
    ys[ys.length - 1] = max;
    for (let k = ys.length - 2; k >= 0; k--) ys[k] = Math.min(ys[k], ys[k + 1] - minGap);
    if (ys[0] < min) for (let k = 0; k < ys.length; k++) ys[k] = min + k * minGap;
  }
  const out = new Array<number>(targets.length);
  order.forEach((o, k) => (out[o.i] = ys[k]));
  return out;
}

/**
 * Vertical positions for labels that each start at `x`, run `width` to the
 * right and aim for `y`. Labels whose horizontal extents overlap (directly or
 * through a chain of others) are spread apart together with `spreadLabels`;
 * labels that can't collide keep their targets. This catches lines ending a
 * slot or two apart, whose labels still overlap on a narrow chart, not only
 * lines ending at the same slot. Returns the positions in the input's order.
 * Pure.
 */
export function placeEndLabels(
  labels: { x: number; width: number; y: number }[],
  minGap: number,
  min: number,
  max: number,
): number[] {
  const byX = labels.map((l, i) => ({ ...l, i })).sort((a, b) => a.x - b.x || a.i - b.i);
  const out = new Array<number>(labels.length);
  let k = 0;
  while (k < byX.length) {
    const group = [byX[k]];
    let right = byX[k].x + byX[k].width;
    for (k++; k < byX.length && byX[k].x < right; k++) {
      group.push(byX[k]);
      right = Math.max(right, byX[k].x + byX[k].width);
    }
    const ys = spreadLabels(group.map((g) => g.y), minGap, min, max);
    group.forEach((g, j) => (out[g.i] = ys[j]));
  }
  return out;
}

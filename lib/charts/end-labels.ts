/**
 * Spread label positions along one axis so none sit closer than `minGap`,
 * keeping each as near its target as possible and inside `[min, max]`. Used
 * to place a label at the end of each line (`MultiLineChart` `endLabels`),
 * where lines often finish near one another. Returns the positions in the
 * input's order. Pure.
 *
 * Labels keep their order along the axis: a pass downward pushes each label
 * clear of the one above, then, if the last overflows `max`, a pass upward
 * pulls them back. When they can't all fit, they stack from `min`.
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

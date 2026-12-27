/**
 * Pure geometry helpers shared by the SVG charts (extracted in #104 so
 * GrowthColumns and MonthBarChart stop reimplementing the same math). No React,
 * no DOM — just value→pixel mapping, so they're SSR-safe and unit-testable, and
 * ready for the line/area charts the Net Worth / FIRE surfaces will want.
 *
 * Compose these; there is deliberately no configurable chart component. A bar
 * chart, a target meter, and a future trend line all share these two scales but
 * draw entirely different marks.
 */

/**
 * The ceiling a chart's value axis scales to: the largest of `values`, never
 * below `floor` (so an all-zero or empty dataset still divides cleanly),
 * optionally lifted by `headroom` — e.g. `0.15` leaves 15% of space above the
 * tallest mark so a reference line drawn at the max isn't flush to the top.
 */
export function domainMax(
  values: number[],
  { headroom = 0, floor = 1 }: { headroom?: number; floor?: number } = {},
): number {
  return Math.max(...values, floor) * (1 + headroom);
}

/**
 * Maps a data value to a pixel length along a value axis of `extentPx`, scaled
 * so `max` fills the extent. Negative values clamp to 0 — bars don't invert;
 * callers fold the app's signed amounts down to zero before drawing. `max` is
 * floored at a tiny positive internally, so a degenerate 0 domain can't divide
 * by zero (a $0.30-only month with no plan still yields a finite length).
 *
 * `length(v)` is a bar's height; a y-coordinate is `baseline - length(v)`,
 * which also positions horizontal reference lines at `baseline - length(target)`.
 */
export function linearScale(max: number, extentPx: number) {
  const safeMax = max > 0 ? max : 1;
  return {
    length: (value: number) => (Math.max(0, value) / safeMax) * extentPx,
  };
}

/**
 * Evenly divides a horizontal `extentPx` (beginning at `startPx`) into `count`
 * equal slots and centers content in each. `center(i)` is the mid-x of slot i;
 * a bar of width `w` sits at `center(i) - w / 2`. Bar width stays the caller's
 * choice, since each chart sizes bars differently. `count` is floored at 1 so
 * an empty dataset can't divide by zero.
 */
export function bandScale(count: number, extentPx: number, startPx = 0) {
  const slot = extentPx / Math.max(1, count);
  return {
    slot,
    center: (i: number) => startPx + slot * i + slot / 2,
  };
}

/**
 * Evenly places `count` points **edge-to-edge** across `extentPx` (beginning at
 * `startPx`): `at(0) === startPx`, `at(count - 1) === startPx + extentPx`. This
 * is the x-placement for a line/area chart — vertices span the full width —
 * whereas {@link bandScale} centers marks in slots (bars). A single point sits
 * at the start (no span to divide); `count` of 0 is treated the same.
 */
export function spreadX(count: number, extentPx: number, startPx = 0) {
  const span = count > 1 ? extentPx / (count - 1) : 0;
  return { at: (i: number) => startPx + span * i };
}

/**
 * Maps a value in a **signed** `[min, max]` domain to a y pixel measured from
 * the top of an `extentPx`-tall axis: `max → 0`, `min → extentPx`. Unlike
 * {@link linearScale} (a 0..max length for bars that never invert), this
 * supports negative values — a net-worth line dips below zero — and gives the
 * zero baseline as `y(0)` for an area fill or a zero reference line. A
 * degenerate `min === max` domain maps everything to the vertical middle, so a
 * flat series draws a centered line instead of dividing by zero.
 */
export function extentScale(min: number, max: number, extentPx: number) {
  const span = max - min;
  // One `y` closure with the degenerate guard inside: a `min === max` domain
  // maps everything to the vertical middle instead of dividing by zero, while a
  // real domain scales normally. Keeping it a single arrow (rather than two
  // return shapes) avoids an unused parameter on the degenerate branch.
  return {
    y: (value: number) => (span <= 0 ? extentPx / 2 : ((max - value) / span) * extentPx),
  };
}

/** The step multiples a "nice" axis may use, per power of ten. */
const NICE_MULTIPLES = [1, 2, 2.5, 5] as const;

/** Decimal places that print every multiple of `step` exactly (2.5 → 1, 0.25 → 2). */
function stepDecimals(step: number): number {
  for (let d = 0; d < 12; d++) {
    if (Math.abs(Math.round(step * 10 ** d) - step * 10 ** d) < 1e-9) return d;
  }
  return 12;
}

/**
 * A "nice" value axis for a signed `[min, max]` domain: expands the bounds out to
 * round numbers and returns the gridline `ticks` between them. This is what lets
 * a trend chart draw labelled horizontal gridlines a reader can map the line's
 * height onto — and, in fit-to-data mode, gives a padded domain that fills the
 * plot with the data's own range instead of flattening it against zero.
 *
 * The step is a 1 / 2 / 2.5 / 5 × 10ⁿ multiple, chosen from the raw range
 * (#236 chunk 2): of the steps giving between one fewer and two more intervals
 * than `tickCount` asks for, it keeps the one whose bounds hug the data most
 * tightly, so the axis ends near the data instead of nearly doubling it
 * (0–210K now gets a 0–250K axis, not 0–400K). Ties go to the interval count
 * nearest the target, then to the finer step. Bounds are multiples of the
 * step, so a domain spanning zero always has a zero gridline.
 *
 * `tickCount` is a target, not a guarantee. A degenerate `min === max` domain is
 * widened to a band around the value so a flat series still yields sane,
 * non-duplicate ticks rather than dividing by zero. Pure — no rendering — so it
 * unit-tests like the other scale helpers.
 */
export function niceScale(
  min: number,
  max: number,
  tickCount = 4,
): { niceMin: number; niceMax: number; ticks: number[]; step: number } {
  if (min === max) {
    // Widen a flat domain to ±10% (or ±1 at zero) so there's a range to divide.
    const pad = Math.abs(min) > 0 ? Math.abs(min) * 0.1 : 1;
    min -= pad;
    max += pad;
  }
  const target = Math.max(1, tickCount - 1);
  const fewest = Math.max(1, target - 1);
  const most = target + 2;
  const exponent = Math.floor(Math.log10((max - min) / target));

  type Candidate = { step: number; lo: number; hi: number; intervals: number };
  let best: Candidate | null = null;
  let fallback: Candidate | null = null;
  const better = (a: Candidate, b: Candidate | null) => {
    if (!b) return true;
    const spanA = a.hi - a.lo;
    const spanB = b.hi - b.lo;
    if (Math.abs(spanA - spanB) > 1e-9 * Math.max(1, spanB)) return spanA < spanB;
    const offA = Math.abs(a.intervals - target);
    const offB = Math.abs(b.intervals - target);
    return offA !== offB ? offA < offB : a.step < b.step;
  };

  for (let e = exponent - 1; e <= exponent + 1; e++) {
    for (const m of NICE_MULTIPLES) {
      const step = m * 10 ** e;
      const lo = Math.floor(min / step + 1e-9) * step;
      const hi = Math.ceil(max / step - 1e-9) * step;
      const intervals = Math.round((hi - lo) / step);
      const c: Candidate = { step, lo, hi, intervals };
      if (intervals >= fewest && intervals <= most) {
        if (better(c, best)) best = c;
      } else if (
        !fallback ||
        Math.abs(intervals - target) < Math.abs(fallback.intervals - target)
      ) {
        fallback = c;
      }
    }
  }
  const chosen = (best ?? fallback) as Candidate;
  const { step, intervals } = chosen;
  const decimals = stepDecimals(step);
  const round = (v: number) => {
    const r = Number(v.toFixed(decimals));
    return r === 0 ? 0 : r; // no "-0" tick
  };
  const niceMin = round(chosen.lo);
  const ticks = Array.from({ length: intervals + 1 }, (_, i) => round(niceMin + i * step));
  return { niceMin, niceMax: ticks[ticks.length - 1], ticks, step };
}

/**
 * The fewest fraction digits (0…`maxDigits`) at which `format` prints every
 * tick exactly and distinctly (#236): a label is exact when one more digit
 * wouldn't change it. A compact "$1.5M" with one digit hides a $1.45M tick, so
 * a 50K-step axis needs two; a $500K-step axis needs none. Formatters that ignore
 * `digits` are stable at 0. Pure, so the gridlines stay a dumb renderer.
 */
export function axisDigits(
  ticks: number[],
  format: (value: number, digits: number) => string,
  maxDigits = 3,
): number {
  for (let d = 0; d < maxDigits; d++) {
    const labels = ticks.map((t) => format(t, d));
    const exact = ticks.every((t, i) => labels[i] === format(t, d + 1));
    if (exact && new Set(labels).size === labels.length) return d;
  }
  return maxDigits;
}

/**
 * Which of `count` axis labels to draw so at most about `maxLabels` show: the
 * first, the last, and every `ceil(count / maxLabels)`th between. Keeps a long
 * monthly axis from crowding while its ends stay labelled. A stride label
 * less than a full step before the last is dropped: the last label is
 * end-anchored, so its whole width extends back toward its neighbour, and
 * wide labels ("Nov 2025") would otherwise collide.
 */
export function labelStride(count: number, maxLabels: number): (i: number) => boolean {
  const step = Math.max(1, Math.ceil(count / Math.max(1, maxLabels)));
  const last = count - 1;
  return (i) => i === 0 || i === last || (i % step === 0 && (step === 1 || last - i >= step));
}

/** A label's estimated rendered width: about 0.58em per character (Nunito digits and caps). */
export function textWidth(label: string, fontPx: number): number {
  return label.length * fontPx * 0.58;
}

/**
 * The x for a centered axis label so it stays inside `[0, viewWidth]`: the
 * label's width is estimated from its length (about 0.58em per character),
 * and a label that would spill past an edge is pulled in just far enough.
 * Column charts center every label under its column, so without this a wide
 * label under the last column ("Jun 2026") runs off the chart.
 */
export function clampLabelX(center: number, label: string, viewWidth: number, fontPx = 10): number {
  const half = textWidth(label, fontPx) / 2;
  return Math.min(Math.max(center, half), viewWidth - half);
}

import type { MonthlyTrendPoint } from "@/types/budget";
import type { TrendsCompare, YearMonthBand, YearMonthSeries } from "@/types/trends";

/**
 * What the month-by-month spending charts compare this year with (#236 chunk
 * 12; stories 38–40): Spending pace and Monthly expenses by year share one
 * Compare with choice. These helpers pick the years each choice draws and
 * build the earlier years' range band. Pure; no I/O.
 */

/** The most years "Chosen years" can draw beside this year. */
export const MAX_COMPARE_YEARS = 3;

/** The fewest complete earlier years that make a range worth drawing. */
export const MIN_RANGE_YEARS = 2;

/**
 * Earlier years that have every month recorded, oldest first: the years an
 * earlier-years range is made from. A first year that starts mid-year is left
 * out, since its missing months would read as zero spending and pull the low
 * edge down. The latest year (in progress) is never earlier.
 */
export function completeEarlierYears(points: MonthlyTrendPoint[]): number[] {
  if (points.length === 0) return [];
  const yms = new Set(points.map((p) => p.ym));
  const first = Number(points[0].ym.slice(0, 4));
  const latest = Number(points[points.length - 1].ym.slice(0, 4));
  const years: number[] = [];
  for (let y = first; y < latest; y++) {
    if (yms.has(`${y}-01`) && yms.has(`${y}-12`)) years.push(y);
  }
  return years;
}

/**
 * The rows a choice draws, oldest first: the latest year always, with the two
 * before it (`last2`), alone over the band (`range`), or with the chosen
 * years (`years`).
 */
export function comparedRows(rows: YearMonthSeries[], compare: TrendsCompare): YearMonthSeries[] {
  const latest = rows.at(-1);
  if (!latest) return [];
  if (compare.kind === "range") return [latest];
  if (compare.kind === "years") {
    const chosen = new Set(compare.years);
    return rows.filter((r) => r === latest || chosen.has(r.year));
  }
  return rows.slice(-3);
}

/**
 * Each month's low and high across `years` (story 39), from `rows`. A month
 * no such year has a value for is `null` on both edges, so the band breaks
 * there.
 */
export function earlierYearsBand(rows: YearMonthSeries[], years: number[]): YearMonthBand {
  const inRange = rows.filter((r) => years.includes(r.year));
  const edge = (pick: (a: number, b: number) => number) =>
    Array.from({ length: 12 }, (_, i) => {
      const values = inRange.flatMap((r) => (r.values[i] === null ? [] : [r.values[i] as number]));
      return values.length === 0 ? null : values.reduce((a, b) => pick(a, b));
    });
  return { years: inRange.map((r) => r.year), low: edge(Math.min), high: edge(Math.max) };
}

/**
 * What Compare with can offer for a series (story 38): every earlier year to
 * choose from, newest first, and the complete earlier years a range is made
 * from (`rangeYears`, empty when fewer than `MIN_RANGE_YEARS`, so the range
 * option is hidden). The control and both charts read the same choices, so
 * they always agree on what a URL value means.
 */
export function compareChoices(points: MonthlyTrendPoint[]): { choosable: number[]; rangeYears: number[] } {
  if (points.length === 0) return { choosable: [], rangeYears: [] };
  const first = Number(points[0].ym.slice(0, 4));
  const latest = Number(points[points.length - 1].ym.slice(0, 4));
  const choosable = Array.from({ length: latest - first }, (_, i) => latest - 1 - i);
  const complete = completeEarlierYears(points);
  return { choosable, rangeYears: complete.length >= MIN_RANGE_YEARS ? complete : [] };
}

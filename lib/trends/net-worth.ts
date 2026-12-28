import type { NetWorthPoint } from "@/types/net-worth";
import type { NetWorthChange, SameMonthComparison, SameMonthRow } from "@/types/trends";

/**
 * Net-worth-section calculations for the Trends page (#216 C1–C3). Each takes
 * the dense monthly series from `monthlyNetWorthSeries` (oldest first), the
 * same series the Net worth page's trajectory plots, so the two pages always
 * agree (story 8). Pure; no I/O.
 */

/**
 * Month-over-month change in net worth (C2, story 10), carrying each month's
 * net worth too so the same rows draw the line (C1, story 9). The first month
 * has no prior month to compare against, so the result starts at the second.
 */
export function monthlyNetWorthChange(series: NetWorthPoint[]): NetWorthChange[] {
  return series.slice(1).map((p, i) => ({ ym: p.ym, net: p.net, change: p.net - series[i].net }));
}

/**
 * Net worth in one calendar month against that same month in each prior year
 * (C3, stories 11, 13–15).
 *
 * - **Anchor month.** `month` (1–12) in the latest year of the series, or in
 *   the year before when that month hasn't happened yet, so the current point
 *   is never empty (story 14).
 * - **Years back.** Up to `yearsBack` prior years, or every prior year with
 *   `"all"`. Only years the series covers are included; `availableYearsBack`
 *   reports how many there are, so the control can grow with history (story 13).
 * - **Growth since.** The anchor's net worth minus each year's, as an amount
 *   and a percentage of that year's value (story 15).
 *
 * Returns `null` when the series doesn't reach the anchor month.
 */
export function sameMonthComparison(
  series: NetWorthPoint[],
  month: number,
  yearsBack: number | "all",
): SameMonthComparison | null {
  if (series.length === 0) return null;
  const firstYm = series[0].ym;
  const latestYm = series[series.length - 1].ym;
  const mm = String(month).padStart(2, "0");
  const latestYear = Number(latestYm.slice(0, 4));
  const anchorYear = `${latestYear}-${mm}` <= latestYm ? latestYear : latestYear - 1;
  const anchorYm = `${anchorYear}-${mm}`;
  if (anchorYm < firstYm) return null;

  const netByYm = new Map(series.map((p) => [p.ym, p.net]));
  const anchorNet = netByYm.get(anchorYm)!;

  const priorYears: number[] = [];
  for (let year = anchorYear - 1; `${year}-${mm}` >= firstYm; year--) priorYears.push(year);
  const take = yearsBack === "all" ? priorYears.length : Math.max(0, yearsBack);

  const row = (year: number): SameMonthRow => {
    const ym = `${year}-${mm}`;
    const net = netByYm.get(ym)!;
    const growthSince = anchorNet - net;
    return { year, ym, net, growthSince, growthSincePct: net === 0 ? null : growthSince / Math.abs(net) };
  };

  return {
    anchorYm,
    availableYearsBack: priorYears.length,
    rows: [anchorYear, ...priorYears.slice(0, take)].map(row),
  };
}

/**
 * Compound growth per year from a same-month row to the compared month (#236
 * chunk 13, story 33), so a 1-year gap and a 7-year gap compare fairly:
 * `(anchor ÷ then)^(1 / years) − 1`, where `years` is the whole years
 * between them. `null` for the anchor row itself, and when either net worth
 * is zero or negative, where a compound rate has no meaning.
 */
export function annualisedGrowth(row: SameMonthRow, anchorYm: string): number | null {
  const years = Number(anchorYm.slice(0, 4)) - row.year;
  const anchorNet = row.net + row.growthSince;
  if (years < 1 || row.net <= 0 || anchorNet <= 0) return null;
  return Math.pow(anchorNet / row.net, 1 / years) - 1;
}

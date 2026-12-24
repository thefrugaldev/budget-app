import type { MonthlyTrendPoint } from "@/types/budget";
import type { NetWorthPoint } from "@/types/net-worth";
import type { GrowthPeriod, GrowthSource } from "@/types/trends";

import { monthlyNetWorthChange } from "./net-worth";

/**
 * Where net-worth growth came from (#216 C4, C5; stories 16, 17). Each period's
 * net-worth change is split into "what you saved" (the signed savings-category
 * contributions from `monthlyFlows`) and "market and other growth" (the
 * remainder).
 *
 * - **Coverage.** Only months that have both a prior net-worth month and budget
 *   history are counted. Net worth reaches back further than the budget, so the
 *   split starts at the first `flows` month. With no budget history at all, the
 *   result is `[]`.
 * - **Periods.** `"monthly"` gives one entry per month. `"yearly"` sums each
 *   calendar year; a partial first or latest year sums just the months it has.
 *   `"rolling12"` sums each full run of 12 consecutive months, keyed by its
 *   last month.
 *
 * Pure; no I/O.
 */
export function growthSources(
  series: NetWorthPoint[],
  flows: MonthlyTrendPoint[],
  period: GrowthPeriod,
): GrowthSource[] {
  if (flows.length === 0) return [];
  const firstFlowYm = flows[0].ym;
  const savedByYm = new Map(flows.map((f) => [f.ym, f.saved]));
  const months = monthlyNetWorthChange(series)
    .filter((c) => c.ym >= firstFlowYm)
    .map((c): GrowthSource => {
      const saved = savedByYm.get(c.ym) ?? 0;
      return { key: c.ym, fromYm: c.ym, toYm: c.ym, change: c.change, saved, market: c.change - saved };
    });

  if (period === "monthly") return months;
  if (period === "rolling12") {
    return months.slice(11).map((m, i) => combine(m.toYm, months.slice(i, i + 12)));
  }
  const byYear = new Map<string, GrowthSource[]>();
  for (const m of months) {
    const year = m.toYm.slice(0, 4);
    byYear.set(year, [...(byYear.get(year) ?? []), m]);
  }
  return [...byYear.entries()].map(([year, ms]) => combine(year, ms));
}

/** Sum consecutive monthly entries into one period keyed `key`. */
function combine(key: string, months: GrowthSource[]): GrowthSource {
  const change = months.reduce((sum, m) => sum + m.change, 0);
  const saved = months.reduce((sum, m) => sum + m.saved, 0);
  return {
    key,
    fromYm: months[0].fromYm,
    toYm: months[months.length - 1].toYm,
    change,
    saved,
    market: change - saved,
  };
}

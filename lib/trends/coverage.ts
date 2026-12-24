import type { MonthlyTrendPoint } from "@/types/budget";
import type { NetWorthPoint } from "@/types/net-worth";
import type {
  ChartAvailability,
  ChartRequirement,
  SourceCoverage,
  TrendsCoverage,
} from "@/types/trends";

/**
 * How much recorded history the Trends page has (#216 chunk 7), and whether
 * each chart has enough of it. Charts with too little history show an empty
 * or limited state instead of a broken chart (story 6), and the newest month
 * with data becomes every control's default (story 7). Pure; no I/O.
 */

const monthIndex = (ym: string): number => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1;

function span(firstYm: string, lastYm: string): SourceCoverage | null {
  if (lastYm < firstYm) return null;
  return {
    firstYm,
    lastYm,
    months: monthIndex(lastYm) - monthIndex(firstYm) + 1,
    years: Number(lastYm.slice(0, 4)) - Number(firstYm.slice(0, 4)) + 1,
  };
}

/**
 * The span of each source. Net worth covers its whole monthly series.
 * Spending/saving runs from the first activity to the last month with any
 * spent or saved amount, so empty trailing months (the current month before
 * anything is logged) don't count as data.
 */
export function trendsCoverage(series: NetWorthPoint[], flows: MonthlyTrendPoint[]): TrendsCoverage {
  const netWorth = series.length > 0 ? span(series[0].ym, series[series.length - 1].ym) : null;

  const lastActive = flows.findLast((p) => p.spent !== 0 || p.saved !== 0);
  const flowsSpan = lastActive ? span(flows[0].ym, lastActive.ym) : null;

  const both =
    netWorth && flowsSpan
      ? span(
          netWorth.firstYm > flowsSpan.firstYm ? netWorth.firstYm : flowsSpan.firstYm,
          netWorth.lastYm < flowsSpan.lastYm ? netWorth.lastYm : flowsSpan.lastYm,
        )
      : null;

  const lasts = [netWorth?.lastYm, flowsSpan?.lastYm].filter((ym): ym is string => !!ym);
  const latestYm = lasts.length > 0 ? lasts.reduce((a, b) => (a > b ? a : b)) : null;

  return { netWorth, flows: flowsSpan, both, latestYm };
}

const SOURCE_NOUN: Record<ChartRequirement["source"], string> = {
  netWorth: "net-worth history",
  flows: "spending and saving history",
  both: "net-worth history alongside your budget",
};

const count = (n: number, unit: ChartRequirement["unit"]) =>
  `${n} ${unit === "months" ? "month" : "year"}${n === 1 ? "" : "s"}`;

/**
 * Whether a chart has enough history, with the note to show when it doesn't:
 * none is "empty"; some but under `ready` is "limited" (the chart still draws
 * what there is, and the note says it fills in as more is recorded).
 */
export function chartAvailability(coverage: TrendsCoverage, requirement: ChartRequirement): ChartAvailability {
  const source = coverage[requirement.source];
  const noun = SOURCE_NOUN[requirement.source];
  if (!source) return { state: "empty", note: `No ${noun} yet.` };
  const have = requirement.unit === "months" ? source.months : source.years;
  if (have >= requirement.ready) return { state: "ready", note: null };
  return {
    state: "limited",
    note: `Only ${count(have, requirement.unit)} of ${noun} so far. This chart fills in from ${count(requirement.ready, requirement.unit)}.`,
  };
}

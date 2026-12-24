/**
 * Pure Trends-page calculations (#216). Import from `@/lib/trends`; chart-data
 * types come from `@/types/trends`.
 *
 *   - monthly-flows.ts   the continuous monthly spent/saved series everything derives from
 *   - spending.ts        expenses per year, monthly by year, running total by year (C6–C8)
 *   - saving.ts          trailing expenses vs. savings, savings rate by year (C9–C10)
 *   - net-worth.ts       monthly change and same month each year, over `monthlyNetWorthSeries` (C1–C3)
 *   - same-month-format.ts  words for the same-month chart: growth since, tooltips, summary (C3)
 *   - net-worth-basis.ts    assets-only vs. with-liabilities series and the switch's note (C1–C5)
 *   - growth-sources.ts  net-worth change split into saved vs. market (C4–C5)
 *   - coverage.ts        how much history each source has, and whether a chart is ready
 *   - catalog.ts         the page's sections and charts: titles, one-liners, requirements
 *   - params.ts          URL params for the per-chart controls
 */
export { monthlyFlows } from "./monthly-flows";
export { expensesByYear, monthlyExpensesByYear, runningExpensesByYear } from "./spending";
export { savingsRateByYear, trailingFlows } from "./saving";
export { monthlyNetWorthChange, sameMonthComparison } from "./net-worth";
export { ASSETS_ONLY, liabilitiesNote, netWorthView, trendsNetWorthSeries } from "./net-worth-basis";
export {
  growthSinceAmount,
  growthSincePercent,
  sameMonthPointDetail,
  sameMonthSummary,
} from "./same-month-format";
export { growthSources } from "./growth-sources";
export { chartAvailability, trendsCoverage } from "./coverage";
export { TRENDS_SECTIONS } from "./catalog";
export {
  GROWTH_PERIODS,
  TRENDS_PARAMS,
  monthOfYm,
  parseLiabilitiesParam,
  parseMonthParam,
  parsePeriodParam,
  parseYearsBackParam,
} from "./params";

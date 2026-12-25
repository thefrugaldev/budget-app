/**
 * Pure Trends-page calculations (#216). Import from `@/lib/trends`; chart-data
 * types come from `@/types/trends`.
 *
 *   - monthly-flows.ts   the continuous monthly spent/saved series everything derives from
 *   - spending.ts        expenses per year, monthly by year, running total by year (C6–C8)
 *   - spending-format.ts words for the spending charts: spans, year lines, tooltips, summaries (C6–C8)
 *   - saving.ts          rolling 12-month expenses vs. savings, savings rate by year (C9–C10)
 *   - saving-format.ts   words for the saving charts: tooltips and summaries (C9–C10)
 *   - net-worth.ts       monthly change and same month each year, over `monthlyNetWorthSeries` (C1–C3)
 *   - same-month-format.ts  words for the same-month chart: growth since, tooltips, summary (C3)
 *   - growth-sources.ts  net-worth change split into saved vs. market (C4–C5)
 *   - growth-sources-format.ts  words for the growth-sources chart: period names, tooltips, summary (C4–C5)
 *   - coverage.ts        how much history each source has, and whether a chart is ready
 *   - catalog.ts         the page's sections and charts: titles, one-liners, requirements
 *   - params.ts          URL params for the per-chart controls
 */
export { monthlyFlows } from "./monthly-flows";
export { expensesByYear, monthlyExpensesByYear, runningExpensesByYear } from "./spending";
export {
  FULL_YEAR_LABEL,
  MONTH_AXIS_LABELS,
  expensesByYearDetail,
  expensesByYearSummary,
  monthlyExpensesSummary,
  spendingPaceSummary,
  throughSeriesLabel,
  throughSpan,
  yearLines,
  yearMonthDetail,
} from "./spending-format";
export { rollingFlows, savingsRateByYear } from "./saving";
export {
  ROLLING_SAVED_LABEL,
  ROLLING_SPENT_LABEL,
  SAVINGS_RATE_LABEL,
  rollingFlowsDetail,
  rollingFlowsSummary,
  savingsRateDetail,
  savingsRateSummary,
} from "./saving-format";
export { monthlyNetWorthChange, sameMonthComparison } from "./net-worth";
export {
  growthSinceAmount,
  growthSincePercent,
  sameMonthPointDetail,
  sameMonthSummary,
} from "./same-month-format";
export { growthSources } from "./growth-sources";
export {
  CHANGE_LABEL,
  MARKET_LABEL,
  SAVED_LABEL,
  growthPeriodLabel,
  growthPeriodName,
  growthSourceDetail,
  growthSourcesSummary,
} from "./growth-sources-format";
export { chartAvailability, trendsCoverage } from "./coverage";
export { TRENDS_SECTIONS } from "./catalog";
export {
  GROWTH_PERIODS,
  TRENDS_PARAMS,
  monthOfYm,
  parseMonthParam,
  parsePeriodParam,
  parseYearsBackParam,
} from "./params";

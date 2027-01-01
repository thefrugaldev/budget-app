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
 *   - net-worth-format.ts  words for net worth over time and monthly change: range summaries (C1, C2)
 *   - range.ts           the 1Y / 3Y / 5Y / All window for month-by-month charts
 *   - in-progress.ts     the month and year in progress, and "so far" wording
 *   - params.ts          URL params for the per-chart controls
 *   - compare.ts         Compare with for the spending charts: years drawn, earlier years' range
 */
export { monthlyFlows } from "./monthly-flows";
export {
  expensesByYear,
  monthlyExpensesByYear,
  runningExpensesByYear,
  throughReference,
} from "./spending";
export {
  MAX_COMPARE_YEARS,
  MIN_RANGE_YEARS,
  compareChoices,
  comparedRows,
  completeEarlierYears,
  earlierYearsBand,
} from "./compare";
export {
  FULL_YEAR_LABEL,
  bandValue,
  earlierRangeLabel,
  rangeStandoutSentence,
  MONTH_AXIS_LABELS,
  expensesByYearDetail,
  expensesByYearSummary,
  monthlyExpensesSummary,
  spendingPaceSummary,
  throughSpan,
  leadingYearCount,
  yearLines,
  yearMonthDetail,
  yearMonthValue,
} from "./spending-format";
export { rollingFlows, savingsRateByYear } from "./saving";
export {
  GAP_SAVED_AHEAD_LABEL,
  GAP_SPENT_AHEAD_LABEL,
  ROLLING_SAVED_LABEL,
  ROLLING_SPENT_LABEL,
  SAVINGS_RATE_LABEL,
  rollingFlowsDetail,
  rollingFlowsSummary,
  rollingPeriodName,
  savingsRateDetail,
  savingsRateSummary,
} from "./saving-format";
export { annualisedGrowth, monthlyNetWorthChange, sameMonthComparison } from "./net-worth";
export { monthlyChangeSummary, netWorthRangeSummary } from "./net-worth-format";
export { rangeLabel, rangeMonths, rangeOptions, rangeWindow, resolveRange } from "./range";
export {
  ANNUALISED_GROWTH_LABEL,
  annualisedGrowthPercent,
  growthSinceAmount,
  growthSincePercent,
  sameMonthPointDetail,
  sameMonthSummary,
} from "./same-month-format";
export { growthRangeOptions, growthRangeWindow, growthSources } from "./growth-sources";
export {
  CHANGE_LABEL,
  MARKET_LABEL,
  SAVED_LABEL,
  growthPeriodLabel,
  growthPeriodName,
  growthPeriodNameSoFar,
  growthSourceDetail,
  growthSourcesSummary,
} from "./growth-sources-format";
export { chartAvailability, trendsCoverage } from "./coverage";
export { isMonthInProgress, isYearInProgress, soFar } from "./in-progress";
export { TRENDS_SECTIONS } from "./catalog";
export {
  CHANGE_DEFAULT_RANGE,
  GROWTH_PERIODS,
  NET_WORTH_DEFAULT_RANGE,
  ROLLING_DEFAULT_RANGE,
  TRENDS_PARAMS,
  compareParamValue,
  growthDefaultRange,
  monthOfYm,
  parseCompareParam,
  parseMonthParam,
  parsePeriodParam,
  parseRangeParam,
  parseYearsBackParam,
} from "./params";

/**
 * Pure Trends-page calculations (#216). Import from `@/lib/trends`; chart-data
 * types come from `@/types/trends`.
 *
 *   - monthly-flows.ts   the continuous monthly spent/saved series everything derives from
 *   - spending.ts        expenses per year, monthly by year, running total by year (C6–C8)
 *   - saving.ts          trailing expenses vs. savings, savings rate by year (C9–C10)
 *   - net-worth.ts       monthly change and same month each year, over `monthlyNetWorthSeries` (C1–C3)
 *   - growth-sources.ts  net-worth change split into saved vs. market (C4–C5)
 */
export { monthlyFlows } from "./monthly-flows";
export { expensesByYear, monthlyExpensesByYear, runningExpensesByYear } from "./spending";
export { savingsRateByYear, trailingFlows } from "./saving";
export { monthlyNetWorthChange, sameMonthComparison } from "./net-worth";
export { growthSources } from "./growth-sources";

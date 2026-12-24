/**
 * Pure Trends-page calculations (#216). Import from `@/lib/trends`; chart-data
 * types come from `@/types/trends`.
 *
 *   - monthly-flows.ts  the continuous monthly spent/saved series everything derives from
 *   - spending.ts       expenses per year, monthly by year, running total by year (C6–C8)
 *   - saving.ts         trailing expenses vs. savings, savings rate by year (C9–C10)
 */
export { monthlyFlows } from "./monthly-flows";
export { expensesByYear, monthlyExpensesByYear, runningExpensesByYear } from "./spending";
export { savingsRateByYear, trailingFlows } from "./saving";

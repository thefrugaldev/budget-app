import type { TrendsSectionSpec } from "@/types/trends";

/**
 * What "saved" covers on Trends: savings-category transactions, which are money
 * moved from take-home pay. Payroll contributions never pass through the budget,
 * so they're missing (the archive Sheet's Savings column included them; #216).
 */
export const SAVINGS_SCOPE_NOTE =
  "Savings count only money moved to savings from take-home pay. Contributions taken out of a paycheck, such as 401(k), HSA and employer matches, aren't included.";

/**
 * Why the savings rate jumps from 2022 (#236 story 45): money added to savings
 * that was never recorded as income (bonuses and stock vests went straight to
 * a savings category), so saved + spent exceeds recorded gross income and the
 * rate reads too high. Static copy, not computed: remove it once that income
 * is recorded.
 */
export const SAVINGS_RATE_ANOMALY_NOTE =
  "From 2022, some money added to savings, such as bonuses and stock vests, wasn't recorded as income, so the rates for those years read higher than they really were.";

/**
 * The Trends page layout (#216 chunk 7, story 3): three sections, each chart
 * with a plain title, the one-line question it answers, and how much history
 * it needs before it reads properly (story 6). Ids match the per-chart tracker
 * in #216. C4 and C5 share one card: the period toggle switches between them.
 */
export const TRENDS_SECTIONS: readonly TrendsSectionSpec[] = [
  {
    key: "net-worth",
    title: "Net worth",
    charts: [
      {
        id: "C1",
        title: "Net worth over time",
        description: "Where your net worth has gone, month by month.",
        requirement: { source: "netWorth", unit: "months", ready: 2 },
      },
      {
        id: "C2",
        title: "Monthly change",
        description: "How much net worth rose or fell each month.",
        requirement: { source: "netWorth", unit: "months", ready: 2 },
      },
      {
        id: "C3",
        title: "Same month each year",
        description: "Net worth in one month of the year, against that month in earlier years.",
        requirement: { source: "netWorth", unit: "years", ready: 2 },
      },
      {
        id: "C4-C5",
        title: "Where growth came from",
        description: "How much of each change came from what you saved, and how much from the market and everything else.",
        requirement: { source: "both", unit: "months", ready: 2 },
        footnote: `${SAVINGS_SCOPE_NOTE} They still raise net worth, so here they count as market and other growth.`,
      },
    ],
  },
  {
    key: "spending",
    title: "Spending",
    charts: [
      {
        id: "C6",
        title: "Expenses per year",
        description: "Each year's total spending, and its spending from January through a chosen month.",
        requirement: { source: "flows", unit: "years", ready: 2 },
      },
      {
        id: "C7",
        title: "Spending pace",
        description: "Running total of spending since January: this year against the last two.",
        requirement: { source: "flows", unit: "years", ready: 2 },
      },
      {
        id: "C8",
        title: "Monthly expenses by year",
        description: "Each month's spending this year, against the same month in the last two years.",
        requirement: { source: "flows", unit: "years", ready: 2 },
      },
    ],
  },
  {
    key: "saving",
    title: "Saving",
    charts: [
      {
        id: "C9",
        title: "Saved vs. spent",
        description: "Savings against expenses, each a rolling 12-month total, so one-off months don't distort the trend.",
        requirement: { source: "flows", unit: "months", ready: 12 },
        footnote: SAVINGS_SCOPE_NOTE,
      },
      {
        id: "C10",
        title: "Savings rate by year",
        description: "The share of gross income saved each year.",
        requirement: { source: "flows", unit: "years", ready: 2 },
        footnote: `${SAVINGS_SCOPE_NOTE} ${SAVINGS_RATE_ANOMALY_NOTE}`,
      },
    ],
  },
];

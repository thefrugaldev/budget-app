/**
 * Chart-data shapes for the Trends page (#216). Each is the output of one pure
 * `lib/trends` calculation and the input of one Trends chart; the trends parity
 * command (#216 chunk 5) diffs these same shapes against the archive export.
 */

/** One calendar year's expense total, full-year and through a chosen month (C6). */
export type YearExpenseTotals = {
  year: number;
  /** Signed sum of expense-category amounts across the whole year (YTD for the latest year). */
  fullYear: number;
  /** Signed sum of expense-category amounts from January through `throughMonth` inclusive. */
  throughMonth: number;
};

/**
 * Twelve month slots (index 0 = January) for one calendar year. `null` marks a
 * month after the series' last month — "not happened yet", distinct from a real
 * zero — so a line chart can stop rather than drop to zero (C7, C8).
 */
export type YearMonthSeries = {
  year: number;
  values: (number | null)[];
};

/** One calendar year's savings rate, with the inputs behind it (C10). */
export type YearSavingsRate = {
  year: number;
  /** Signed sum of savings-category contributions in the year. */
  saved: number;
  /** Gross income for the year (baseline + receipts), per `computeIncomeForRange`. */
  income: number;
  /** `saved / income`, or `null` when income is zero. */
  rate: number | null;
};

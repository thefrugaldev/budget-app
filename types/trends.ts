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

/** One month's net worth and its change from the month before (C1, C2). */
export type NetWorthChange = {
  ym: string;
  net: number;
  /** `net` minus the prior month's `net`. */
  change: number;
};

/** One compared year in the same-month-each-year comparison (C3). */
export type SameMonthRow = {
  year: number;
  ym: string;
  net: number;
  /** The anchor month's net worth minus this row's: growth since then. Zero on the anchor row. */
  growthSince: number;
  /** `growthSince / |net|`, or `null` when `net` is zero. */
  growthSincePct: number | null;
};

/** Net worth in one month of the year against that same month in prior years (C3). */
export type SameMonthComparison = {
  /** The month actually compared: the requested month in the latest year that has it. */
  anchorYm: string;
  /** How many prior years have data for this month: the ceiling for "Years back". */
  availableYearsBack: number;
  /** The anchor year first, then each prior year, newest to oldest. */
  rows: SameMonthRow[];
};

/** Period granularity for the growth-sources chart (C4, C5). */
export type GrowthPeriod = "yearly" | "monthly" | "rolling12";

/** Where one period's net-worth change came from (C4, C5). */
export type GrowthSource = {
  /** "YYYY" for a yearly period; "YYYY-MM" (the last month) for monthly and rolling-12. */
  key: string;
  /** First and last months whose changes are summed, inclusive. */
  fromYm: string;
  toYm: string;
  /** Net-worth change across the period. */
  change: number;
  /** Signed savings-category contributions in the period: "what you saved". */
  saved: number;
  /** `change − saved`: "market and other growth". */
  market: number;
};

/** Which recorded history a Trends chart reads (#216 chunk 7). */
export type TrendsSource = "netWorth" | "flows" | "both";

/** The span of one source's recorded history, inclusive. */
export type SourceCoverage = {
  firstYm: string;
  lastYm: string;
  /** Months from `firstYm` through `lastYm`. */
  months: number;
  /** Distinct calendar years touched by that span. */
  years: number;
};

/**
 * What history the Trends page has to draw from. `both` is where net worth and
 * spending/saving overlap (growth sources needs both). `null` = no history.
 */
export type TrendsCoverage = {
  netWorth: SourceCoverage | null;
  flows: SourceCoverage | null;
  both: SourceCoverage | null;
  /** The newest month any source has data for: the default "latest month". */
  latestYm: string | null;
};

/**
 * How much history a chart needs to be meaningful: at least `ready` months or
 * distinct years of its source. Some but fewer is "limited"; none is "empty".
 */
export type ChartRequirement = {
  source: TrendsSource;
  unit: "months" | "years";
  ready: number;
};

/**
 * Whether a chart has enough history to draw normally, only partly, or not at
 * all, with the plain-language note to show when it isn't ready.
 */
export type ChartAvailability =
  | { state: "ready"; note: null }
  | { state: "limited" | "empty"; note: string };

/** One Trends chart's place on the page: its title, the question it answers, and what it needs. */
export type TrendsChartSpec = {
  /** The tracker id in #216 (C1…C10); several may share one card. */
  id: string;
  title: string;
  /** One line on what the chart answers. */
  description: string;
  requirement: ChartRequirement;
  /** A caveat shown under the chart, e.g. what "saved" leaves out. */
  footnote?: string;
};

/** A Trends page section and the charts in it, in order. */
export type TrendsSectionSpec = {
  key: "net-worth" | "spending" | "saving";
  title: string;
  charts: TrendsChartSpec[];
};

/**
 * How far back a month-by-month Trends chart reaches (#236): the trailing 1, 3
 * or 5 years to the newest month with data, or the whole recorded history.
 */
export type TrendsRange = "1y" | "3y" | "5y" | "all";

/**
 * What the month-by-month spending charts compare this year with (#236 chunk
 * 12): the two years before it, the low-to-high range of earlier complete
 * years, or up to three chosen years.
 */
export type TrendsCompare =
  | { kind: "last2" }
  | { kind: "range" }
  | { kind: "years"; years: number[] };

/**
 * The low-to-high range of `years` for each month (index 0 = January), drawn
 * as a band behind this year's line (#236 chunk 12). `null` where no year in
 * the range has a value.
 */
export type YearMonthBand = {
  years: number[];
  low: (number | null)[];
  high: (number | null)[];
};

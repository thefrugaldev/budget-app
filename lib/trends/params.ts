import type { GrowthPeriod, TrendsRange } from "@/types/trends";

import { TRENDS_RANGES } from "./range";

/**
 * URL search params for the Trends page's per-chart controls (#216 chunk 7).
 * Each control keeps its value in the URL so a view can be bookmarked; a value
 * equal to its default is left out, so the plain page has a clean URL. Parsers
 * never throw: anything missing or malformed falls back to the default, which
 * resolves to the newest month with data (story 7). Pure; no I/O.
 */
export const TRENDS_PARAMS = {
  /** Same month each year (C3): which month of the year to compare, 1–12. */
  month: "month",
  /** Same month each year (C3): how many prior years, or "all". */
  yearsBack: "years",
  /** Where growth came from (C4, C5): yearly, monthly or rolling 12. */
  period: "period",
  /** Expenses per year (C6): compare January through this month, 1–12. */
  through: "through",
  /** Net worth over time (C1): how far back, 1y / 3y / 5y / all (#236). */
  netWorthRange: "nw-range",
  /** Saved vs. spent (C9): how far back, 1y / 3y / 5y / all (#236). */
  rollingRange: "rolling-range",
  /** Monthly change (C2): how far back, 1y / 3y / 5y / all (#236). */
  changeRange: "change-range",
  /** Where growth came from (C4, C5), Monthly and Rolling 12 only: how far back (#236). */
  growthRange: "growth-range",
} as const;

/** Net worth over time opens on its whole history (#236). */
export const NET_WORTH_DEFAULT_RANGE: TrendsRange = "all";

/** Saved vs. spent opens on its whole history (#236). */
export const ROLLING_DEFAULT_RANGE: TrendsRange = "all";

/** Monthly change opens on 3 years, so its columns stay wide enough to read (#236 story 8). */
export const CHANGE_DEFAULT_RANGE: TrendsRange = "3y";

/**
 * Where growth came from's default range, by period (#236): Monthly opens on 3
 * years and Rolling 12 on 5. Yearly takes no range, so it draws everything.
 * The two views share one param, so a range chosen in one carries to the other.
 */
export function growthDefaultRange(period: GrowthPeriod): TrendsRange {
  if (period === "monthly") return "3y";
  if (period === "rolling12") return "5y";
  return "all";
}

export const GROWTH_PERIODS: readonly GrowthPeriod[] = ["yearly", "monthly", "rolling12"];

/** The calendar month (1–12) of a "YYYY-MM" key. */
export function monthOfYm(ym: string): number {
  return Number(ym.slice(5, 7));
}

const wholeNumber = (raw: string | null): number | null =>
  raw !== null && /^\d+$/.test(raw) ? Number(raw) : null;

/** A month of the year, 1–12; anything else falls back. */
export function parseMonthParam(raw: string | null, fallback: number): number {
  const n = wholeNumber(raw);
  return n !== null && n >= 1 && n <= 12 ? n : fallback;
}

/**
 * Years back: `"all"`, or a whole number from 1 to `max`. A number past `max`
 * (history shrank, or a hand-edited URL) clamps to `max`; anything else, or
 * any value when there are no prior years, falls back.
 */
export function parseYearsBackParam(
  raw: string | null,
  max: number,
  fallback: number | "all",
): number | "all" {
  if (max < 1) return fallback;
  if (raw === "all") return "all";
  const n = wholeNumber(raw);
  if (n === null || n < 1) return fallback;
  return Math.min(n, max);
}

/** The growth-sources period; anything else falls back to yearly. */
export function parsePeriodParam(raw: string | null): GrowthPeriod {
  return GROWTH_PERIODS.find((p) => p === raw) ?? "yearly";
}

/** A Trends range; anything else falls back. */
export function parseRangeParam(raw: string | null, fallback: TrendsRange): TrendsRange {
  return TRENDS_RANGES.find((r) => r === raw) ?? fallback;
}

import type { GrowthPeriod, LiabilitiesMode } from "@/types/trends";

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
  /** Net-worth charts (C1–C5): "include" to subtract liabilities; absent = exclude. */
  liabilities: "liabilities",
} as const;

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

/** Liabilities on the net-worth charts; anything but "include" is the default, exclude. */
export function parseLiabilitiesParam(raw: string | null): LiabilitiesMode {
  return raw === "include" ? "include" : "exclude";
}

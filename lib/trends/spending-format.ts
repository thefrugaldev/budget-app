import { fmt, fmtSignedPct } from "@/lib/budget";
import type { LineSeries, PointDetail } from "@/types/charts";
import type { YearExpenseTotals, YearMonthSeries } from "@/types/trends";

import { isYearInProgress } from "./in-progress";

/**
 * Words for the spending charts (#216 C6–C8; stories 18–21): span names, the
 * year lines' identity, tooltips and one-sentence summaries. Every comparison
 * says "more" or "less" (or carries a sign) in text, never color alone. The
 * latest year is the one in progress, so it reads "so far". Pure.
 */

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** The x labels of a January-indexed year: "Jan" … "Dec". */
export const MONTH_AXIS_LABELS: readonly string[] = MONTHS_SHORT;

export const FULL_YEAR_LABEL = "Full year";

/** "Jan–Apr" for January through month 4; "Jan" for January alone. */
export function throughSpan(throughMonth: number): string {
  return throughMonth === 1 ? "Jan" : `Jan–${MONTHS_SHORT[throughMonth - 1]}`;
}

/** The legend name for the Jan–month columns: "Jan–Apr only". */
export function throughSeriesLabel(throughMonth: number): string {
  return `${throughSpan(throughMonth)} only`;
}

/** Hover/focus text for one year's pair of columns (C6). */
export function expensesByYearDetail(
  row: YearExpenseTotals,
  throughMonth: number,
  isLatest: boolean,
): PointDetail {
  return {
    title: isLatest ? `${row.year} so far` : String(row.year),
    detail: [
      `${isLatest ? "Year to date" : FULL_YEAR_LABEL} ${fmt(row.fullYear)}`,
      `${throughSpan(throughMonth)} ${fmt(row.throughMonth)}`,
    ].join("\n"),
  };
}

/** "$3,000 more (+5.0%)" / "$3,000 less (−5.0%)" / "the same", `current` against `prior`. */
function moreOrLess(current: number, prior: number): string {
  const diff = current - prior;
  if (Math.round(diff) === 0) return "the same";
  const pct = prior === 0 ? "" : ` (${fmtSignedPct(diff / Math.abs(prior))})`;
  return `${fmt(Math.abs(diff))} ${diff > 0 ? "more" : "less"}${pct}`;
}

/**
 * One sentence on the latest year's Jan–month spending against the year
 * before: "Jan–Apr 2026: $55,000, $7,000 more (+14.6%) than Jan–Apr 2025."
 * When the chosen month is past the latest month recorded (`lastYm`), it says
 * the latest year hasn't got there yet, so a short year is never silent.
 * Empty when there are no years.
 */
export function expensesByYearSummary(
  rows: YearExpenseTotals[],
  throughMonth: number,
  lastYm: string,
): string {
  const latest = rows.at(-1);
  if (!latest) return "";
  const span = throughSpan(throughMonth);
  const prior = rows.at(-2);
  const head = `${span} ${latest.year}: ${fmt(latest.throughMonth)}`;
  const against = prior
    ? moreOrLessSentence(latest.throughMonth, prior.throughMonth, `${span} ${prior.year}`)
    : ".";
  const lastMonth = Number(lastYm.slice(5, 7));
  const short =
    throughMonth > lastMonth
      ? ` ${latest.year} is only recorded through ${MONTHS_LONG[lastMonth - 1]}.`
      : "";
  return `${head}${against}${short}`;
}

/** ", $X more (+Y%) than {label}." or ", the same as {label}." */
function moreOrLessSentence(current: number, prior: number, label: string): string {
  const words = moreOrLess(current, prior);
  return words === "the same" ? `, the same as ${label}.` : `, ${words} than ${label}.`;
}

/** Series colors, newest year first: the year in progress leads in the primary chart color. */
const YEAR_COLORS = ["text-chart-1", "text-chart-2", "text-chart-3"];

/**
 * One line per year for the month-by-month charts (C7, C8), newest first so
 * the year in progress is the solid, primary line and leads the legend.
 * `MultiLineChart` gives each line its own dash pattern in this order, so
 * years differ by shape, not color alone. The year in progress (`currentYm`)
 * is flagged, so its last month, the one in progress, draws as "so far"
 * (#236 chunk 7).
 */
export function yearLines(rows: YearMonthSeries[], currentYm?: string): LineSeries[] {
  return [...rows].reverse().map((r, i) => ({
    key: String(r.year),
    label: String(r.year),
    colorClass: YEAR_COLORS[i % YEAR_COLORS.length],
    values: r.values,
    inProgress: currentYm !== undefined && isYearInProgress(r.year, currentYm),
  }));
}

/**
 * Whether `monthIndex` (0 = January) of `year` is the month in progress. The
 * month charts index January to December, so this is how a cell knows to say
 * "so far".
 */
function isMonthCellInProgress(year: number, monthIndex: number, currentYm?: string): boolean {
  return currentYm !== undefined && isYearInProgress(year, currentYm) && monthIndex === Number(currentYm.slice(5, 7)) - 1;
}

/** One month's value for a year, with "so far" for the month in progress: "$4,200 so far". */
export function yearMonthValue(value: number, year: number, monthIndex: number, currentYm?: string): string {
  return `${fmt(value)}${isMonthCellInProgress(year, monthIndex, currentYm) ? " so far" : ""}`;
}

/**
 * Hover/focus text for one month across the years (C7, C8): the month's
 * name, then each year's value, newest first. A month that hasn't happened
 * yet is left out, and the month in progress says "so far" (#236 chunk 7).
 */
export function yearMonthDetail(rows: YearMonthSeries[], monthIndex: number, currentYm?: string): PointDetail {
  const lines = [...rows].reverse().flatMap((r) => {
    const v = r.values[monthIndex];
    return v === null || v === undefined ? [] : [`${r.year} ${yearMonthValue(v, r.year, monthIndex, currentYm)}`];
  });
  return { title: MONTHS_LONG[monthIndex], detail: lines.length > 0 ? lines.join("\n") : "No data" };
}

/** The latest year and the index of its last recorded month, or `null`. */
function latestMonth(rows: YearMonthSeries[]): { row: YearMonthSeries; index: number } | null {
  const row = rows.at(-1);
  if (!row) return null;
  const index = row.values.findLastIndex((v) => v !== null);
  return index < 0 ? null : { row, index };
}

/**
 * One sentence on the spending pace (C7): the latest year's running total so
 * far against the year before at the same month. "Through Nov 2026: $150,000
 * spent so far, $12,000 more (+8.7%) than through Nov 2025." Empty when there
 * is no data.
 */
export function spendingPaceSummary(rows: YearMonthSeries[]): string {
  const latest = latestMonth(rows);
  if (!latest) return "";
  const month = MONTHS_SHORT[latest.index];
  const total = latest.row.values[latest.index] as number;
  const head = `Through ${month} ${latest.row.year}: ${fmt(total)} spent so far`;
  const prior = rows.at(-2)?.values[latest.index];
  if (prior === null || prior === undefined) return `${head}.`;
  return `${head}${moreOrLessSentence(total, prior, `through ${month} ${rows.at(-2)!.year}`)}`;
}

/**
 * One sentence that points at the latest year's biggest month (C8), so an
 * unusual month stands out in words too: "Highest month in 2026 so far:
 * January, $17,000." The month in progress (`currentYm`, #236 chunk 7) is
 * left out, since a part-month can't fairly be called high or low, unless it
 * is the only month there is; then it's labelled "so far". Empty when there
 * is no data.
 */
export function monthlyExpensesSummary(rows: YearMonthSeries[], currentYm?: string): string {
  const latest = latestMonth(rows);
  if (!latest) return "";
  const { year } = latest.row;
  const present = latest.row.values.flatMap((v, i) => (v === null ? [] : [{ v, i }]));
  const finished = present.filter((p) => !isMonthCellInProgress(year, p.i, currentYm));
  if (finished.length === 0) {
    const only = present[0];
    return `Only ${MONTHS_LONG[only.i]} ${year} so far: ${fmt(only.v)}.`;
  }
  const top = finished.reduce((best, p) => (p.v > best.v ? p : best));
  return `Highest month in ${year} so far: ${MONTHS_LONG[top.i]}, ${fmt(top.v)}.`;
}

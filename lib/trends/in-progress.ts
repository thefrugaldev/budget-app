/**
 * The period in progress (#236 chunk 7): the current month, and the current
 * year on year-by-year charts, drawn and worded as "so far" so a part-month
 * or part-year isn't read as finished. `currentYm` is the month the page
 * renders in (`currentMonthKey()`), passed down so no chart reads the date
 * itself. Pure.
 */

/** Whether `ym` ("YYYY-MM") is the month in progress. */
export function isMonthInProgress(ym: string, currentYm: string): boolean {
  return ym === currentYm;
}

/** Whether `year` is the year in progress. */
export function isYearInProgress(year: number, currentYm: string): boolean {
  return year === Number(currentYm.slice(0, 4));
}

/** `"December 2026 so far"` for a period in progress, otherwise `name` unchanged. */
export function soFar(name: string, inProgress: boolean): string {
  return inProgress ? `${name} so far` : name;
}

/**
 * Currency and date-label formatting for budget surfaces. Pure presentation
 * helpers — no domain logic. All date formatting is pinned to UTC so server
 * and client render identical strings regardless of the runtime timezone.
 */

export function fmt(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    // Whole dollars once the *magnitude* clears $100, cents below it — keyed on
    // the absolute value so a negative (a liability, a refund) rounds the same as
    // its positive twin. Without the `abs`, every negative fell under the `< 100`
    // branch and rendered cents ("-$300,000.00" beside a clean "$549,341").
    maximumFractionDigits: Math.abs(amount) >= 100 ? 0 : 2,
  });
}

/**
 * A change in dollars with its direction as a sign: `"+$1,200"`, `"−$300"`.
 * Zero reads `"$0"` unsigned. The minus is a true minus sign (U+2212), so the
 * direction is carried in text, never color alone. Uses {@link fmt}'s rounding.
 */
export function fmtSigned(amount: number): string {
  if (amount === 0) return "$0";
  return `${amount < 0 ? "−" : "+"}${fmt(Math.abs(amount))}`;
}

/**
 * A compact change with its direction as a sign, for labels on a chart:
 * `"+$152K"`, `"−$48K"`. Zero reads `"$0"` unsigned; the minus is U+2212, as in
 * {@link fmtSigned}. Uses {@link fmtCompact}'s rounding.
 */
export function fmtSignedCompact(amount: number, maximumFractionDigits = 0): string {
  const body = fmtCompact(Math.abs(amount), maximumFractionDigits);
  if (body === "$0") return body;
  return `${amount < 0 ? "−" : "+"}${body}`;
}

/**
 * A fraction as a percentage to one decimal, with thousands grouped: `0.284` →
 * `"28.4%"`, `12.018` → `"1,201.8%"`. `null` (no base to divide by) reads `"—"`.
 */
export function fmtPct(fraction: number | null): string {
  if (fraction === null) return "—";
  // `+ 0` turns a rounded −0 into 0, so a tiny loss doesn't read "-0.0%". It
  // leaves NaN as NaN, so a bad input shows up instead of passing as 0.0%.
  const percent = Math.round(fraction * 1000) / 10 + 0;
  return `${percent.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

/**
 * A fractional change as a signed percentage to one decimal: `0.223` →
 * `"+22.3%"`, `-0.081` → `"−8.1%"` (true minus, like {@link fmtSigned}). A
 * change that rounds to zero reads `"0.0%"`, unsigned; `null` reads `"—"`.
 */
export function fmtSignedPct(fraction: number | null): string {
  if (fraction === null) return "—";
  const text = fmtPct(Math.abs(fraction));
  return text === "0.0%" ? text : `${fraction < 0 ? "−" : "+"}${text}`;
}

export function fmtExact(amount: number): string {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

/**
 * Compact currency for tight spaces — `"$210k"`, `"$1.2M"`. The chart value-axis
 * gutter's format (shared by the line/area charts) where the exact figure lives
 * in the tooltip / data table instead. Keep the exact `fmt` for anywhere a
 * precise amount matters.
 */
export function fmtCompact(amount: number, maximumFractionDigits = 1): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    minimumFractionDigits: 0,
    maximumFractionDigits,
  });
}

/**
 * A day as "Today", "Yesterday" or "Thu, Dec 3". With `withOtherYear`, a day in
 * an earlier or later year than `today` adds its year ("Fri, Mar 29, 2024"), so
 * an old date can't pass for a recent one (#257: an account last updated in
 * 2024). UTC-pinned like the other date helpers.
 */
export function dayLabel(
  iso: string,
  today = new Date(),
  { withOtherYear = false }: { withOtherYear?: boolean } = {},
): string {
  const todayIso = today.toISOString().slice(0, 10);
  if (iso === todayIso) return "Today";
  const y = new Date(today);
  y.setUTCDate(today.getUTCDate() - 1);
  if (iso === y.toISOString().slice(0, 10)) return "Yesterday";
  return new Date(iso + "T00:00:00Z").toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(withOtherYear && iso.slice(0, 4) !== todayIso.slice(0, 4) ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
}

/**
 * Full calendar date for a "YYYY-MM-DD" string, e.g. `"May 15, 2026"`. Used for
 * the one-time income card's last-receipt line. UTC-pinned like the other date
 * helpers so server and client render identically.
 */
export function longDateLabel(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

const MONTH_NAME = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" });

/** A month of the year's full name, 1–12: `3` → `"March"`. */
export function monthName(month: number): string {
  return MONTH_NAME.format(new Date(Date.UTC(2000, month - 1, 1)));
}

export function monthLabelShort(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", { month: "short", timeZone: "UTC" });
}

/** Abbreviated month with year, e.g. `"2026-09"` → `"Sep 2026"` — compact enough
 * for an inline chip where the full `monthLabel` ("September 2026") is too long. */
export function monthShortYear(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Compact label for an inclusive `[startYm, endYm]` month span — the caption the
 * Growth Columns wear so the chart always states the window it plots (#160).
 * A single month reads as `"Aug 2026"`; a same-year span drops the repeated year
 * (`"Jan–Dec 2023"`); a cross-year span carries the year on both ends
 * (`"Mar 2025 – Aug 2026"`). Assumes `startYm <= endYm` (lexical, as the month
 * keys are). UTC-pinned via the month helpers it composes.
 */
export function formatMonthSpan(startYm: string, endYm: string): string {
  if (startYm === endYm) return monthShortYear(startYm);
  const sameYear = startYm.slice(0, 4) === endYm.slice(0, 4);
  if (sameYear) {
    return `${monthLabelShort(startYm)}–${monthLabelShort(endYm)} ${endYm.slice(0, 4)}`;
  }
  return `${monthShortYear(startYm)} – ${monthShortYear(endYm)}`;
}

"use client";

import { useSearchParam } from "@/hooks/useSearchParam";
import { monthName } from "@/lib/budget";
import { parseMonthParam } from "@/lib/trends";

import { ControlSelect } from "./ControlSelect";

const MONTHS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: monthName(i + 1) }));

/**
 * Picks a month of the year for one chart, kept in the URL under `param`
 * (#216 chunk 7). Defaults to `defaultMonth`, the newest month with data
 * (story 7); choosing the default clears the param for a clean URL.
 */
export function MonthControl({
  param,
  label,
  defaultMonth,
}: {
  param: string;
  label: string;
  defaultMonth: number;
}) {
  const [raw, setRaw] = useSearchParam(param);
  const month = parseMonthParam(raw, defaultMonth);
  return (
    <ControlSelect
      label={label}
      value={String(month)}
      options={MONTHS}
      onChange={(next) => setRaw(Number(next) === defaultMonth ? null : next)}
    />
  );
}

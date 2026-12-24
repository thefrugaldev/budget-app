"use client";

import { useSearchParam } from "@/hooks/useSearchParam";
import { TRENDS_PARAMS, parseYearsBackParam } from "@/lib/trends";

import { ControlSelect } from "./ControlSelect";

/**
 * How many prior years a comparison reaches back, 1…`max` or "All years",
 * kept in the URL (#216 chunk 7). `max` grows with recorded history, so the
 * options do too. Choosing the default clears the param.
 */
export function YearsBackControl({
  max,
  defaultValue = "all",
}: {
  /** Prior years with data. */
  max: number;
  defaultValue?: number | "all";
}) {
  const [raw, setRaw] = useSearchParam(TRENDS_PARAMS.yearsBack);
  const value = parseYearsBackParam(raw, max, defaultValue);
  const options = [
    ...Array.from({ length: max }, (_, i) => ({
      value: String(i + 1),
      label: `${i + 1} year${i === 0 ? "" : "s"}`,
    })),
    { value: "all", label: "All years" },
  ];
  return (
    <ControlSelect
      label="Years back"
      value={String(value)}
      options={options}
      onChange={(next) => setRaw(next === String(defaultValue) ? null : next)}
    />
  );
}

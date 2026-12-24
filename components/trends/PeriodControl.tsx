"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useSearchParam } from "@/hooks/useSearchParam";
import { TRENDS_PARAMS, parsePeriodParam } from "@/lib/trends";
import type { GrowthPeriod } from "@/types/trends";

const OPTIONS: readonly { value: GrowthPeriod; label: string }[] = [
  { value: "yearly", label: "Yearly" },
  { value: "monthly", label: "Monthly" },
  { value: "rolling12", label: "Rolling 12" },
];

/**
 * The Yearly / Monthly / Rolling 12 switch for growth sources (#216 chunk 7),
 * kept in the URL. Yearly is the default and leaves the URL clean.
 */
export function PeriodControl() {
  const [raw, setRaw] = useSearchParam(TRENDS_PARAMS.period);
  return (
    <SegmentedControl
      label="Period"
      options={OPTIONS}
      value={parsePeriodParam(raw)}
      onChange={(next) => setRaw(next === "yearly" ? null : next)}
    />
  );
}

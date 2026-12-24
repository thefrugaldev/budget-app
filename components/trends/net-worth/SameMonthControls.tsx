"use client";

import { useTrendsNetWorthSeries } from "@/hooks/useTrendsNetWorthSeries";
import { MonthControl } from "@/components/trends/MonthControl";
import { YearsBackControl } from "@/components/trends/YearsBackControl";
import { SAME_MONTH_DEFAULT_YEARS_BACK, useSameMonthView } from "@/hooks/useSameMonthView";
import { TRENDS_PARAMS } from "@/lib/trends";

/**
 * The same-month chart's controls (#216 C3, stories 12–13): the month to
 * compare, defaulting to the newest month with data, and how many years back,
 * whose options grow with history and stop at the years the chosen month
 * actually has. Hidden when there is no earlier year to choose from.
 */
export function SameMonthControls() {
  const series = useTrendsNetWorthSeries();
  const { defaultMonth, comparison } = useSameMonthView(series);
  const max = comparison?.availableYearsBack ?? 0;
  return (
    <>
      <MonthControl param={TRENDS_PARAMS.month} label="Month to compare" defaultMonth={defaultMonth} />
      {max > 0 && <YearsBackControl max={max} defaultValue={SAME_MONTH_DEFAULT_YEARS_BACK} />}
    </>
  );
}

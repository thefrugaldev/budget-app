import { cn } from "@/lib/utils";
import type { ChartSeries, LegendMark } from "@/types/charts";

import { LineSample } from "./LineSample";

/**
 * The series key for a multi-series chart: a mark beside each series' name, so
 * series are told apart by their written label, never by color alone. `mark`
 * picks the sample: a filled swatch for columns, or a short stroke in the
 * series' color and dash pattern for lines, a dot for point markers, or a
 * light swatch for a shaded band; an entry's own `legendMark` overrides it (a column chart's reference marker). The sample is decorative
 * (`aria-hidden`); the name is the information.
 */
export function ChartLegend({
  series,
  mark = "swatch",
  className,
}: {
  series: ChartSeries[];
  mark?: LegendMark;
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground", className)}>
      {series.map((s) => {
        const sample = s.legendMark ?? mark;
        return (
          <li key={s.key} className="flex items-center gap-1.5">
            {sample === "dot" ? (
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full bg-current", s.colorClass)} />
            ) : sample === "line" ? (
              <LineSample colorClass={s.colorClass} dash={s.dash} />
            ) : sample === "area" ? (
              <span aria-hidden className={cn("h-2.5 w-3.5 shrink-0 rounded-sm border border-current/60 bg-current/25", s.colorClass)} />
            ) : (
              <span aria-hidden className={cn("size-2.5 rounded-sm bg-current", s.colorClass)} />
            )}
            <span>{s.label}</span>
          </li>
        );
      })}
    </ul>
  );
}

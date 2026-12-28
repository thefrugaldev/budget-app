import { cn } from "@/lib/utils";
import type { ChartSeries } from "@/types/charts";

/**
 * The series key for a multi-series chart: a mark beside each series' name, so
 * series are told apart by their written label, never by color alone. `mark`
 * picks the sample: a filled swatch for columns, or a short stroke in the
 * series' color and dash pattern for lines; an entry's own `legendMark`
 * overrides it (a column chart's reference marker). The sample is decorative
 * (`aria-hidden`); the name is the information.
 */
export function ChartLegend({
  series,
  mark = "swatch",
  className,
}: {
  series: ChartSeries[];
  mark?: "swatch" | "line";
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground", className)}>
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          {(s.legendMark ?? mark) === "line" ? (
            <svg aria-hidden width="20" height="6" className={cn("shrink-0", s.colorClass)}>
              <line
                x1="1"
                x2="19"
                y1="3"
                y2="3"
                stroke="currentColor"
                strokeWidth={2}
                strokeDasharray={s.dash}
              />
            </svg>
          ) : (
            <span aria-hidden className={cn("size-2.5 rounded-sm bg-current", s.colorClass)} />
          )}
          <span>{s.label}</span>
        </li>
      ))}
    </ul>
  );
}

import { cn } from "@/lib/utils";
import type { ChartSeries } from "@/types/charts";

/**
 * The series key for a multi-series chart: a color swatch beside each series'
 * name, so series are told apart by their written label, never by color alone.
 * The swatch is decorative (`aria-hidden`); the name is the information.
 */
export function ChartLegend({ series, className }: { series: ChartSeries[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground", className)}>
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span aria-hidden className={cn("size-2.5 rounded-sm bg-current", s.colorClass)} />
          <span>{s.label}</span>
        </li>
      ))}
    </ul>
  );
}

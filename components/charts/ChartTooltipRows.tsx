import { cn } from "@/lib/utils";
import type { PointDetailRow } from "@/types/charts";

import { LineSample } from "./LineSample";

/**
 * A table tooltip's rows (`ChartTooltip`, #267): one grid row per series with
 * line sample, name, recorded/carried dot, value and note, and the footer
 * below a rule. Columns no row uses (no samples, markers or notes) are left
 * out, so a simple table carries no empty gutters. Nothing wraps; the name
 * column is the one that gives way, cut with an ellipsis.
 */
export function ChartTooltipRows({ rows, footer }: { rows: PointDetailRow[]; footer?: PointDetailRow }) {
  const all = footer ? [...rows, footer] : rows;
  const has = {
    sample: all.some((r) => r.sample),
    marker: all.some((r) => r.marker),
    note: all.some((r) => r.note),
  };
  const columns = [
    has.sample ? "auto" : null,
    "minmax(0, 1fr)",
    has.marker ? "auto" : null,
    "auto",
    has.note ? "auto" : null,
  ].filter(Boolean);

  const cells = (r: PointDetailRow) => [
    has.sample && (
      <span key="sample" className="flex items-center">
        {r.sample && <LineSample colorClass={r.sample.colorClass} dash={r.sample.dash} />}
      </span>
    ),
    <span key="label" className={cn("truncate", r.emphasis && "font-semibold")}>
      {r.label}
    </span>,
    has.marker && (
      <span key="marker" className="flex items-center justify-center">
        {r.marker && (
          <span
            className={cn(
              "size-1.5 rounded-full",
              r.marker === "recorded" ? "bg-muted-foreground" : "ring-1 ring-muted-foreground",
            )}
          />
        )}
      </span>
    ),
    <span key="value" className={cn("text-right tabular-nums", r.emphasis ? "font-semibold" : "font-medium")}>
      {r.value}
    </span>,
    has.note && (
      <span key="note" className="text-right text-[11px] text-muted-foreground tabular-nums">
        {r.note}
      </span>
    ),
  ];

  return (
    <div
      className="mt-1 grid items-center gap-x-2 gap-y-0.5 whitespace-nowrap"
      style={{ gridTemplateColumns: columns.join(" ") }}
    >
      {rows.map((r) => (
        <div key={r.key} className="contents">
          {cells(r)}
        </div>
      ))}
      {footer && (
        <>
          <div className="col-span-full my-0.5 border-t border-border" />
          <div className="contents">{cells(footer)}</div>
        </>
      )}
    </div>
  );
}

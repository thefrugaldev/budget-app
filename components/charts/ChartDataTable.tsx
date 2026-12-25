import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A chart's data as a real table: the accessible text alternative every chart
 * ships (AGENTS.md accessibility baseline). By default it's `sr-only`, a
 * navigable table for screen readers mirroring what the chart draws (prior art:
 * the Net worth trajectory). Set `visible` when the figures are worth showing
 * everyone, such as the same-month chart's "growth since then" table (C3).
 *
 * The first column is the row header (`<th scope="row">`); the rest are values,
 * right-aligned in tabular figures.
 *
 * Hidden, the table sits inside an `sr-only` div rather than carrying the class
 * itself: a table grows to fit its rows whatever height it's given, so an
 * `sr-only` table of a long series stays clipped from view but still stretches
 * the page's scroll height, leaving blank space below the last card.
 */
export function ChartDataTable({
  caption,
  columns,
  rows,
  visible = false,
  className,
}: {
  caption: string;
  /** Column headings; the first heads the row-header column. */
  columns: string[];
  rows: { key: string; header: ReactNode; cells: ReactNode[] }[];
  visible?: boolean;
  className?: string;
}) {
  const table = (
    <table className={cn(visible && "w-full text-sm tabular-nums", className)}>
      <caption className={visible ? "sr-only" : undefined}>{caption}</caption>
      <thead>
        <tr className={visible ? "border-b border-border text-xs text-muted-foreground" : undefined}>
          {columns.map((c, i) => (
            <th key={c} scope="col" className={visible ? cn("py-1.5 font-medium", i === 0 ? "text-left" : "text-right") : undefined}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} className={visible ? "border-b border-border/60 last:border-0" : undefined}>
            <th scope="row" className={visible ? "py-1.5 text-left font-medium" : undefined}>
              {r.header}
            </th>
            {r.cells.map((cell, i) => (
              <td key={i} className={visible ? "py-1.5 text-right" : undefined}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
  return visible ? table : <div className="sr-only">{table}</div>;
}

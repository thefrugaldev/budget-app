import type { ReactNode } from "react";

import type { ChartAvailability } from "@/types/trends";

/**
 * One Trends chart's card (#216 chunk 7): a plain title, the one line saying
 * what the chart answers (story 3), its controls, and the chart. When history
 * is short, a note says so (story 6). An empty chart shows only the note and
 * no controls, since there is nothing to control; a limited chart still draws
 * what there is, under the note. Read-only: nothing here edits data, so it
 * looks the same for viewers (story 5). An optional `footnote` states a caveat
 * under the chart, such as what "saved" leaves out.
 */
export function TrendsChartCard({
  title,
  description,
  availability,
  controls,
  footnote,
  children,
}: {
  title: string;
  description: string;
  availability: ChartAvailability;
  controls?: ReactNode;
  footnote?: string;
  children: ReactNode;
}) {
  const empty = availability.state === "empty";
  return (
    <article className="rounded-3xl bg-card p-5 ring-1 ring-border sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold">{title}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        </div>
        {!empty && controls && <div className="flex flex-wrap items-center gap-3">{controls}</div>}
      </div>
      {availability.note && (
        <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
          {availability.note}
        </p>
      )}
      {!empty && <div className="mt-4">{children}</div>}
      {!empty && footnote && <p className="mt-3 text-xs text-muted-foreground">{footnote}</p>}
    </article>
  );
}

/**
 * Stand-in for a Trends chart that hasn't shipped yet (#216 chunk 7). Holds
 * the chart's footprint so the page layout is final, and says plainly that the
 * chart is coming.
 */
export function ChartPlaceholder() {
  return (
    <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
      Chart coming soon
    </div>
  );
}

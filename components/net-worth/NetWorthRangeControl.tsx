"use client";

import { NET_WORTH_RANGES } from "@/lib/net-worth/range-window";
import { cn } from "@/lib/utils";
import type { NetWorthRange } from "@/types/net-worth";

/**
 * The YTD / 12M / All buttons over a Net worth chart (#263: shared by
 * Trajectory and By account). A labelled group of pressed-state buttons, so
 * the chosen range is announced, not shown by fill alone.
 */
export function NetWorthRangeControl({
  value,
  onChange,
}: {
  value: NetWorthRange;
  onChange: (next: NetWorthRange) => void;
}) {
  return (
    <div role="group" aria-label="Time range" className="flex items-center gap-1">
      {NET_WORTH_RANGES.map((r) => (
        <button
          key={r.key}
          type="button"
          aria-pressed={value === r.key}
          onClick={() => onChange(r.key)}
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-medium ring-1 transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === r.key
              ? "bg-foreground text-background ring-foreground"
              : "bg-card text-muted-foreground ring-border hover:text-foreground",
          )}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

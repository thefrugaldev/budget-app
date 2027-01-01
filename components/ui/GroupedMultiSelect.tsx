"use client";

import { Popover } from "@base-ui/react/popover";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { Checkbox } from "@/components/ui/Checkbox";
import { cn } from "@/lib/utils";

/**
 * A popover of grouped checkboxes behind a summary trigger (shared by the
 * `/transactions` category filter and the Net worth By account chart's
 * account picker, #263). It owns the markup only: the caller decides what the
 * selection means (empty = all, or at least one), what the trigger says, and
 * the one header action (Clear, Reset).
 *
 * Each option is a native checkbox inside a `<label>` naming it, so it's
 * reachable with Tab and toggled with Space. Base UI's popover supplies
 * Escape to close and returns focus to the trigger. The list scrolls within
 * `60vh`, so it fits a phone screen.
 */
export function GroupedMultiSelect({
  triggerLabel,
  summary,
  summaryMuted = false,
  title,
  groups,
  selected,
  onToggle,
  action,
}: {
  /** The trigger's accessible name, such as "Filter by category". */
  triggerLabel: string;
  /** What the trigger shows: the current selection, summarised. */
  summary: string;
  /** Tones the summary down, for a selection that means "nothing picked". */
  summaryMuted?: boolean;
  /** The popover's heading and accessible name. */
  title: string;
  groups: { key: string; label: string; items: { id: string; label: string; icon?: ReactNode }[] }[];
  selected: ReadonlySet<string>;
  onToggle: (id: string, on: boolean) => void;
  /** A header button, or null to leave it out. */
  action: { label: string; onClick: () => void } | null;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={triggerLabel}
        className="flex items-center justify-between gap-1 rounded-md bg-background px-2 py-1.5 text-sm ring-1 ring-border outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className={cn("truncate", summaryMuted && "text-muted-foreground")}>{summary}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="start" collisionPadding={8} className="z-50">
          <Popover.Popup
            aria-label={title}
            className="max-h-[min(24rem,60vh)] w-64 overflow-y-auto rounded-xl bg-card p-1.5 shadow-xl ring-1 ring-border outline-none data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity"
          >
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {title}
              </span>
              {action && (
                <button
                  type="button"
                  onClick={action.onClick}
                  className="cursor-pointer rounded px-1.5 py-0.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {action.label}
                </button>
              )}
            </div>
            {groups.map((group) => (
              <div key={group.key} className="mt-1">
                <span className="block px-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground/70">
                  {group.label}
                </span>
                {group.items.map((item) => (
                  <label
                    key={item.id}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
                  >
                    <Checkbox
                      label={item.label}
                      checked={selected.has(item.id)}
                      onCheckedChange={(on) => onToggle(item.id, on)}
                    />
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </label>
                ))}
              </div>
            ))}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

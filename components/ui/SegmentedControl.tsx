"use client";

import { cn } from "@/lib/utils";

/**
 * A compact single-choice switch of text options: a `role="radiogroup"` of
 * `aria-checked` pill buttons, in the card-header pill style of the Net Worth
 * trajectory's range buttons. The selected option is filled and checked, so
 * state never rests on color alone. Controlled: the caller owns `value`.
 *
 * Arrow keys move the choice between options (wrapping), like a native radio
 * group; Tab enters and leaves the group.
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  /** Accessible name for the group: say what it controls. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  const index = options.findIndex((o) => o.value === value);

  const move = (step: number, from: HTMLElement) => {
    const next = (index + step + options.length) % options.length;
    onChange(options[next].value);
    const buttons = from.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    buttons?.[next]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={label} className={cn("flex items-center gap-1", className)}>
      {options.map((option, i) => {
        const selected = i === index;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            // Roving focus: only the checked option is a Tab stop.
            tabIndex={selected || (index === -1 && i === 0) ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                e.preventDefault();
                move(1, e.currentTarget);
              } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                e.preventDefault();
                move(-1, e.currentTarget);
              }
            }}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium ring-1 transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "bg-primary text-primary-foreground ring-primary"
                : "bg-background text-muted-foreground ring-border hover:bg-muted hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

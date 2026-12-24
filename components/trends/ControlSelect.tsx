"use client";

import { useId } from "react";

/**
 * A compact labelled native `<select>` for a Trends chart control (#216
 * chunk 7). The visible label is a real `<label htmlFor>`, never a
 * placeholder, and focus keeps the house ring.
 */
export function ControlSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (next: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center gap-1.5">
      <label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md bg-background px-2 py-1 text-xs text-foreground ring-1 ring-border outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

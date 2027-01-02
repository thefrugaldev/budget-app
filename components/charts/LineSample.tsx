import { cn } from "@/lib/utils";

/**
 * A short stroke in a series' colour and dash pattern, naming which line a
 * legend entry or tooltip row belongs to. Decorative (`aria-hidden`): the
 * series' written name beside it is the information.
 */
export function LineSample({ colorClass, dash, className }: { colorClass: string; dash?: string; className?: string }) {
  return (
    <svg aria-hidden width="20" height="6" className={cn("shrink-0", colorClass, className)}>
      <line x1="1" x2="19" y1="3" y2="3" stroke="currentColor" strokeWidth={2} strokeDasharray={dash} />
    </svg>
  );
}

/**
 * The Trends page's one colour map (#236 chunk 8; ADR 0002 §8): each measure
 * keeps the same token tone on every chart, so the page's colours are learned
 * once. Presentation-only constants, co-located with the Trends charts like
 * `components/ui/dialogClasses.ts`.
 *
 * Green and red mean only up and down. Nothing else on the page uses them, so
 * a colour never hints at good or bad when it means something else. Up and
 * down still say so in words in every tooltip and table.
 */
export const TRENDS_COLORS = {
  /** Net worth, and its change. */
  netWorth: "text-foreground",
  /** What you saved, and the savings rate. */
  saved: "text-chart-1",
  /** Spending. */
  spent: "text-chart-6",
  /** Market and other growth. The only cool tone (ADR 0002 §8): never pair it with spending. */
  market: "text-chart-5",
  /** A rise. */
  up: "text-chart-2",
  /** A fall. */
  down: "text-chart-3",
  /** A secondary figure beside a measure (e.g. a Jan–through-month total). */
  secondary: "text-muted-foreground",
} as const;

/**
 * Earlier years, newest first, after the current year: a stepped neutral ramp
 * that fades with age. Each step stays over 3:1 on the card in both themes.
 * Lines also keep their own dash patterns, so years never differ by colour alone.
 */
const EARLIER_YEAR_TONES = ["text-muted-foreground", "text-muted-foreground/70"] as const;

/**
 * Tones for year series, newest first: the current year in `currentTone` (the
 * measure's own colour), then the neutral ramp. Years past the ramp keep its
 * faintest step.
 */
export function yearTones(currentTone: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) =>
    i === 0 ? currentTone : EARLIER_YEAR_TONES[Math.min(i - 1, EARLIER_YEAR_TONES.length - 1)],
  );
}

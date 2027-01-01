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
 * Earlier years, newest first, after the leading years: spending plum at
 * falling strength, so every line still reads as spending (ADR 0002 §8). The
 * steps are only slightly apart (85% to 75% is about 1.2:1), so the fade is a
 * hint, not what tells years apart: the dash patterns and the year labels at
 * line ends do that. Each step stays over 3:1 on the card in both
 * themes (light: 4.1:1 and 3.3:1; dark: 5.4:1 and 4.5:1); plum below 75% drops
 * under 3:1 in light mode, so the ramp can't go further. Years never differ by
 * colour alone. Literal class names, so Tailwind generates them.
 */
const EARLIER_YEAR_TONES = ["text-chart-6/85", "text-chart-6/75"] as const;

/**
 * Tones for spending's year series (C7, C8), newest first: the first
 * `leading` years in full spending plum, then the fading ramp. Years past the
 * ramp keep its faintest step. `leading` is 2 early in a year, when this year
 * has too little data to be the chart's main line (`leadingYearCount`).
 */
export function yearTones(count: number, leading = 1): string[] {
  return Array.from({ length: count }, (_, i) =>
    i < leading ? TRENDS_COLORS.spent : EARLIER_YEAR_TONES[Math.min(i - leading, EARLIER_YEAR_TONES.length - 1)],
  );
}

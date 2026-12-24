import type { PointDetail } from "@/types/charts";

/**
 * The `aria-label` for a chart point: its title, then its detail with any line
 * breaks joined by commas, since a screen reader would run separate lines
 * together. Shared by every interactive chart frame so they read alike. Pure.
 */
export function pointAriaLabel(detail: PointDetail): string {
  return detail.detail ? `${detail.title}. ${detail.detail.replaceAll("\n", ", ")}` : detail.title;
}

/**
 * Sizing for the shared plot frames (`LinePlot`, `ColumnPlot`) once they draw
 * at their real on-screen width instead of scaling a fixed drawing (#236
 * chunk 3). One SVG unit is one CSS pixel, so text renders at its true size on a
 * phone, and how much fits — the plot's height, the value gutter, how many x
 * labels — is decided here from the measured width. Pure; no DOM.
 */

import { textWidth } from "./scale";

/** Axis label size in px: the frames' `text-xs`. */
export const AXIS_FONT_PX = 12;

/** The width a frame draws at before it's measured (server render, first paint). */
export const DEFAULT_PLOT_WIDTH = 680;

const MIN_HEIGHT = 180;
const MAX_HEIGHT = 280;

/**
 * Plot height for a `width`: 30% of it, kept between 180 and 280px, so a
 * desktop chart stays as tall as before (it scaled to ~275px) and a phone
 * chart isn't squashed to a strip.
 */
export function plotHeight(width: number): number {
  return Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, Math.round(width * 0.3)));
}

/** Left gutter that fits the widest value label right-aligned beside the plot. */
export function gutterWidth(labels: string[], fontPx = AXIS_FONT_PX): number {
  const widest = labels.reduce((w, l) => Math.max(w, textWidth(l, fontPx)), 0);
  return Math.ceil(widest) + 12;
}

/**
 * How many x labels fit across `innerWidth`, judged by the widest label (at
 * least 2, so both ends stay labelled). Feeds `labelStride`, so a narrow chart
 * thins its labels instead of overlapping them. `labelStride` spaces a budget
 * of `n` labels about `innerWidth / n` apart, and the end labels hug the plot
 * edges (start-/end-anchored), so an end label reaches a whole width toward its
 * neighbour, not half: that spacing must be at least 1.5 widths plus the gap.
 * Column charts center every label (clamped inside the plot), so they pass
 * `edgeAnchored: false` and need only one width plus the gap.
 */
export function labelBudget(
  innerWidth: number,
  labels: string[],
  { edgeAnchored = true, fontPx = AXIS_FONT_PX, gap = 16 }: { edgeAnchored?: boolean; fontPx?: number; gap?: number } = {},
): number {
  const widest = labels.reduce((w, l) => Math.max(w, textWidth(l, fontPx)), 0);
  const reach = edgeAnchored ? 1.5 : 1;
  return Math.max(2, Math.floor(innerWidth / (reach * widest + gap)));
}

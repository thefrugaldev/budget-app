/**
 * Year ticks for month-by-month axes that span several years (#236 chunk 4):
 * one label per January, reading just the year, so the labels sit at even,
 * meaningful steps instead of wherever a stride lands ("May 2019", "Jul
 * 2020"). Pure; no DOM. The frames place them with `fitTicks`.
 */

import type { PlacedTick, XTick } from "@/types/charts";

import { AXIS_FONT_PX } from "./frame";
import { textWidth } from "./scale";

/** Year strides to thin to, finest first, before falling back to decades of decades. */
const STRIDES = [1, 2, 5, 10];

/**
 * A tick at each January in `yms` ("YYYY-MM", one per slot), labelled with the
 * year. Fewer than two Januaries isn't a multi-year axis, so it returns none
 * and the frame keeps its own labels.
 */
export function yearTicks(yms: string[]): XTick[] {
  const ticks = yms.flatMap((ym, index) => (ym.slice(5, 7) === "01" ? [{ index, label: ym.slice(0, 4) }] : []));
  return ticks.length >= 2 ? ticks : [];
}

/**
 * Which of `ticks` to draw and where, centered under `centerAt(index)` in a
 * view `viewWidth` wide:
 *
 * - **Thin.** Every 1, 2, 5 or 10 ticks, the finest whose spacing fits a label
 *   plus `gap`, counted back from the last tick so the latest year always shows.
 * - **Keep the ends inside.** A label that would spill past either side of the
 *   view is pulled in just far enough.
 * - **Never collide.** A label pulled in that way can land on its neighbour,
 *   so walking back from the last kept tick, any tick closer than a label plus
 *   `gap` to the one after it is dropped.
 */
export function fitTicks(
  ticks: XTick[],
  centerAt: (index: number) => number,
  viewWidth: number,
  { fontPx = AXIS_FONT_PX, gap = 16 }: { fontPx?: number; gap?: number } = {},
): PlacedTick[] {
  if (ticks.length === 0) return [];
  const widest = Math.max(...ticks.map((t) => textWidth(t.label, fontPx)));
  const need = widest + gap;
  const span = centerAt(ticks[ticks.length - 1].index) - centerAt(ticks[0].index);
  const each = ticks.length > 1 ? span / (ticks.length - 1) : Infinity;
  const stride =
    STRIDES.find((s) => s * each >= need) ?? Math.ceil(need / each / 10) * 10;

  const last = ticks.length - 1;
  const placed = ticks
    .filter((_, k) => (last - k) % stride === 0)
    .map((t) => {
      const half = textWidth(t.label, fontPx) / 2;
      return { ...t, x: Math.min(Math.max(centerAt(t.index), half), viewWidth - half) };
    });

  const kept: PlacedTick[] = [];
  for (let k = placed.length - 1; k >= 0; k--) {
    const next = kept[0];
    if (!next || next.x - placed[k].x >= need) kept.unshift(placed[k]);
  }
  return kept;
}

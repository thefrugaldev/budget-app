import type { NetWorthRange } from "@/types/net-worth";

/** The range control's options, in order. */
export const NET_WORTH_RANGES: readonly { key: NetWorthRange; label: string }[] = [
  { key: "ytd", label: "YTD" },
  { key: "12m", label: "12M" },
  { key: "all", label: "All" },
];

/**
 * The slice of an ascending monthly series a range shows, as `[start, end)`
 * indices into `yms` ("YYYY-MM"). Shared by the Trajectory and By account
 * charts (#263), so both windows follow the same rules:
 *
 * - `all`: the whole series.
 * - `12m`: the trailing twelve recorded months.
 * - `ytd`: the months in `currentYm`'s calendar year. This can be empty or a
 *   single month early in a new year, so callers check the length.
 *
 * Pure.
 */
export function rangeSlice(yms: readonly string[], range: NetWorthRange, currentYm: string): [number, number] {
  if (range === "all") return [0, yms.length];
  if (range === "12m") return [Math.max(0, yms.length - 12), yms.length];
  const year = currentYm.slice(0, 4);
  const start = yms.findIndex((ym) => ym.slice(0, 4) === year);
  if (start < 0) return [0, 0];
  const last = yms.findLastIndex((ym) => ym.slice(0, 4) === year);
  return [start, last + 1];
}

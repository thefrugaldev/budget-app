import { describe, expect, it } from "vitest";

import { shiftMonth } from "@/lib/budget";

import {
  TRENDS_RANGES,
  rangeLabel,
  rangeMonths,
  rangeOptions,
  rangeSpanWords,
  rangeStartWords,
  rangeWindow,
  resolveRange,
} from "./range";

/** `count` monthly points ending at `last`, oldest first. */
const months = (last: string, count: number) =>
  Array.from({ length: count }, (_, i) => ({ ym: shiftMonth(last, i - count + 1), net: i }));

describe("rangeWindow", () => {
  const series = months("2026-12", 92); // May 2019 … Dec 2026

  it("keeps N years back through the newest month, both ends included", () => {
    const w = rangeWindow(series, "3y");
    expect(w[0].ym).toBe("2023-12");
    expect(w.at(-1)?.ym).toBe("2026-12");
    expect(w).toHaveLength(37);
    expect(rangeWindow(series, "1y")[0].ym).toBe("2025-12");
    expect(rangeWindow(series, "5y")[0].ym).toBe("2021-12");
  });

  it("anchors on the newest month in the series, not today", () => {
    const w = rangeWindow(months("2024-06", 60), "1y");
    expect(w[0].ym).toBe("2023-06");
    expect(w.at(-1)?.ym).toBe("2024-06");
  });

  it("returns the whole series for All or a range longer than the history", () => {
    expect(rangeWindow(series, "all")).toBe(series);
    const short = months("2026-12", 20);
    expect(rangeWindow(short, "3y")).toEqual(short);
  });

  it("keeps the window by month even when the series has gaps", () => {
    const gappy = [{ ym: "2020-01" }, { ym: "2025-06" }, { ym: "2026-01" }, { ym: "2026-06" }];
    expect(rangeWindow(gappy, "1y").map((p) => p.ym)).toEqual(["2025-06", "2026-01", "2026-06"]);
  });

  it("is empty for an empty series", () => {
    expect(rangeWindow([], "1y")).toEqual([]);
  });
});

describe("rangeMonths", () => {
  const changes = months("2026-12", 91); // Jun 2019 … Dec 2026

  it("keeps exactly 12 × N months of changes, ending at the newest", () => {
    const w = rangeMonths(changes, "3y");
    expect(w[0].ym).toBe("2024-01");
    expect(w.at(-1)?.ym).toBe("2026-12");
    expect(w).toHaveLength(36);
    expect(rangeMonths(changes, "1y")).toHaveLength(12);
    expect(rangeMonths(changes, "5y")).toHaveLength(60);
  });

  it("returns the whole series for All or a range longer than the history", () => {
    expect(rangeMonths(changes, "all")).toBe(changes);
    const short = months("2026-12", 30);
    expect(rangeMonths(short, "3y")).toEqual(short);
  });

  it("is empty for an empty series", () => {
    expect(rangeMonths([], "3y")).toEqual([]);
  });
});

describe("rangeOptions", () => {
  it("offers every range when history is longer than five years", () => {
    expect(rangeOptions(months("2026-12", 92))).toEqual(["1y", "3y", "5y", "all"]);
  });

  it("judges each preset by the chart's own window", () => {
    // 36 changes are exactly 3 years: 3Y by months draws everything.
    expect(rangeOptions(months("2026-12", 36), rangeMonths)).toEqual(["1y", "all"]);
    expect(rangeOptions(months("2026-12", 37), rangeMonths)).toEqual(["1y", "3y", "all"]);
  });

  it("leaves out ranges that would show the same as All", () => {
    expect(rangeOptions(months("2026-12", 40))).toEqual(["1y", "3y", "all"]);
    // Exactly 3 years plus the start month: 3Y draws everything, so it's dropped.
    expect(rangeOptions(months("2026-12", 37))).toEqual(["1y", "all"]);
    expect(rangeOptions(months("2026-12", 6))).toEqual(["all"]);
    expect(rangeOptions([])).toEqual(["all"]);
  });
});

describe("resolveRange", () => {
  it("keeps an offered range and falls back to All for one that isn't", () => {
    expect(resolveRange("3y", ["1y", "3y", "all"])).toBe("3y");
    expect(resolveRange("5y", ["1y", "3y", "all"])).toBe("all");
  });
});

describe("range words", () => {
  it("labels every range for the control", () => {
    expect(TRENDS_RANGES.map(rangeLabel)).toEqual(["1Y", "3Y", "5Y", "All"]);
  });

  it("names the span and its start, singular for one year", () => {
    expect(rangeSpanWords("1y")).toBe("over the last year");
    expect(rangeSpanWords("5y")).toBe("over the last 5 years");
    expect(rangeSpanWords("all")).toBeNull();
    expect(rangeStartWords("1y")).toBe("A year earlier");
    expect(rangeStartWords("3y")).toBe("3 years earlier");
    expect(rangeStartWords("all")).toBeNull();
  });
});

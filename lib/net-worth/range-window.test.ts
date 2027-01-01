import { describe, expect, it } from "vitest";

import { rangeSlice } from "./range-window";

const yms = ["2025-10", "2025-11", "2025-12", "2026-01", "2026-02"];

describe("rangeSlice", () => {
  it("shows everything for All", () => {
    expect(rangeSlice(yms, "all", "2026-02")).toEqual([0, 5]);
  });

  it("shows the trailing twelve months for 12M", () => {
    const long = Array.from({ length: 20 }, (_, i) => `20${String(25 + Math.floor(i / 12))}-${String((i % 12) + 1).padStart(2, "0")}`);
    expect(rangeSlice(long, "12m", "2026-08")).toEqual([8, 20]);
    expect(rangeSlice(yms, "12m", "2026-02")).toEqual([0, 5]);
  });

  it("shows the current calendar year for YTD", () => {
    expect(rangeSlice(yms, "ytd", "2026-02")).toEqual([3, 5]);
  });

  it("is empty for YTD before the year's first record", () => {
    expect(rangeSlice(yms, "ytd", "2027-01")).toEqual([0, 0]);
  });

  it("is empty for YTD before the local date is known", () => {
    expect(rangeSlice(yms, "ytd", "")).toEqual([0, 0]);
  });
});

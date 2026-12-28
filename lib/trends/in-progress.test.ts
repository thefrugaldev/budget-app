import { describe, expect, it } from "vitest";

import { isMonthInProgress, isYearInProgress, soFar } from "./in-progress";

describe("in progress", () => {
  it("flags the current month and no other", () => {
    expect(isMonthInProgress("2026-12", "2026-12")).toBe(true);
    expect(isMonthInProgress("2026-11", "2026-12")).toBe(false);
    expect(isMonthInProgress("2025-12", "2026-12")).toBe(false);
  });

  it("flags the current year and no other", () => {
    expect(isYearInProgress(2026, "2026-01")).toBe(true);
    expect(isYearInProgress(2025, "2026-01")).toBe(false);
  });

  it("labels a period in progress so far", () => {
    expect(soFar("December 2026", true)).toBe("December 2026 so far");
    expect(soFar("November 2026", false)).toBe("November 2026");
  });
});

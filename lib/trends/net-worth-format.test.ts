import { describe, expect, it } from "vitest";

import { monthlyChangeSummary, netWorthRangeSummary } from "./net-worth-format";

const p = (ym: string, net: number) => ({ ym, net });

describe("netWorthRangeSummary", () => {
  it("says the change and the span for a trailing range", () => {
    expect(netWorthRangeSummary([p("2023-12", 1_000_000), p("2026-12", 1_400_000)], "3y")).toBe(
      "From $1,000,000 in December 2023 to $1,400,000 in December 2026, up $400,000 (+40.0%) over the last 3 years.",
    );
  });

  it("says no span for All", () => {
    expect(netWorthRangeSummary([p("2019-05", 100_000), p("2026-12", 90_000)], "all")).toBe(
      "From $100,000 in May 2019 to $90,000 in December 2026, down $10,000 (−10.0%).",
    );
  });

  it("leaves out the percentage when the start isn't positive", () => {
    expect(netWorthRangeSummary([p("2025-12", -50_000), p("2026-12", 25_000)], "1y")).toBe(
      "From -$50,000 in December 2025 to $25,000 in December 2026, up $75,000 over the last year.",
    );
  });

  it("says no change when the ends match", () => {
    expect(netWorthRangeSummary([p("2025-12", 5_000), p("2026-12", 5_000)], "1y")).toBe(
      "From $5,000 in December 2025 to $5,000 in December 2026, no change over the last year.",
    );
  });

  it("names the one month, or nothing", () => {
    expect(netWorthRangeSummary([p("2026-12", 5_000)], "all")).toBe("$5,000 in December 2026.");
    expect(netWorthRangeSummary([], "all")).toBe("");
  });
});

describe("monthlyChangeSummary", () => {
  const c = (ym: string, change: number) => ({ ym, net: 0, change });

  it("counts up and down months over a trailing range", () => {
    expect(monthlyChangeSummary([c("2024-01", 500), c("2024-02", -200), c("2024-03", 300)], "3y")).toBe(
      "2 up months and 1 down month over the last 3 years.",
    );
    expect(monthlyChangeSummary([c("2026-12", 500)], "1y")).toBe("1 up month and 0 down months over the last year.");
  });

  it("leaves the month in progress out of the count, and says so", () => {
    const changes = [c("2026-10", 500), c("2026-11", 300), c("2026-12", -6_000)];
    expect(monthlyChangeSummary(changes, "1y", "2026-12")).toBe(
      "2 up months and 0 down months over the last year, not counting December 2026 so far.",
    );
    // A window that ends before the month in progress counts everything.
    expect(monthlyChangeSummary(changes, "1y", "2027-01")).toBe("2 up months and 1 down month over the last year.");
  });

  it("dates All from the month before the first change", () => {
    expect(monthlyChangeSummary([c("2019-06", 500), c("2019-07", 0)], "all")).toBe(
      "1 up month and 0 down months since May 2019.",
    );
  });

  it("is empty with no changes", () => {
    expect(monthlyChangeSummary([], "all")).toBe("");
  });
});

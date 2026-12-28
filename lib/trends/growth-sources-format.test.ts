import { describe, expect, it } from "vitest";

import type { GrowthSource } from "@/types/trends";

import {
  growthPeriodLabel,
  growthPeriodName,
  growthSourceDetail,
  growthSourcesSummary,
} from "./growth-sources-format";

const source = (over: Partial<GrowthSource>): GrowthSource => ({
  key: "2025",
  fromYm: "2025-01",
  toYm: "2025-12",
  change: 80_000,
  saved: 60_000,
  market: 20_000,
  ...over,
});

describe("growthPeriodLabel", () => {
  it("uses the year for yearly periods and the last month otherwise", () => {
    expect(growthPeriodLabel(source({}), "yearly")).toBe("2025");
    expect(growthPeriodLabel(source({ key: "2026-06", fromYm: "2026-06", toYm: "2026-06" }), "monthly")).toBe("Jun 2026");
    expect(growthPeriodLabel(source({ key: "2026-06", fromYm: "2025-07", toYm: "2026-06" }), "rolling12")).toBe("Jun 2026");
  });
});

describe("growthPeriodName", () => {
  it("names a full year by its number", () => {
    expect(growthPeriodName(source({}), "yearly")).toBe("2025");
  });

  it("names a partial year by its months", () => {
    expect(growthPeriodName(source({ key: "2026", fromYm: "2026-01", toYm: "2026-11" }), "yearly")).toBe("Jan–Nov 2026");
    expect(growthPeriodName(source({ key: "2020", fromYm: "2020-03", toYm: "2020-12" }), "yearly")).toBe("Mar–Dec 2020");
  });

  it("names a month, and a rolling 12 by the month it ends", () => {
    expect(growthPeriodName(source({ fromYm: "2026-06", toYm: "2026-06" }), "monthly")).toBe("June 2026");
    expect(growthPeriodName(source({ fromYm: "2025-07", toYm: "2026-06" }), "rolling12")).toBe("12 months to June 2026");
  });
});

describe("growthSourceDetail", () => {
  it("gives the change and both halves, signed", () => {
    expect(growthSourceDetail(source({ change: -5_000, saved: 3_000, market: -8_000 }), "yearly")).toEqual({
      title: "2025",
      detail: "Net worth down $5,000\nWhat you saved +$3,000\nMarket and other growth −$8,000",
    });
  });

  it("says no change when the period was flat", () => {
    expect(growthSourceDetail(source({ change: 0, saved: 0, market: 0 }), "yearly").detail).toBe(
      "No change in net worth\nWhat you saved $0\nMarket and other growth $0",
    );
  });
});

describe("growthSourcesSummary", () => {
  it("describes the latest period", () => {
    const sources = [source({ key: "2024", fromYm: "2024-01", toYm: "2024-12" }), source({ key: "2025" })];
    expect(growthSourcesSummary(sources, "yearly")).toBe(
      "2025: net worth up $80,000, of which +$60,000 you saved and +$20,000 market and other growth.",
    );
  });

  it("signs a market loss", () => {
    expect(
      growthSourcesSummary([source({ fromYm: "2026-08", toYm: "2026-08", change: -10_000, saved: 5_000, market: -15_000 })], "monthly"),
    ).toBe("August 2026: net worth down $10,000, of which +$5,000 you saved and −$15,000 market and other growth.");
  });

  it("adds the months' total over the range for Monthly", () => {
    const sources = [
      source({ key: "2026-11", fromYm: "2026-11", toYm: "2026-11", change: 3_000, saved: 2_000, market: 1_000 }),
      source({ key: "2026-12", fromYm: "2026-12", toYm: "2026-12", change: -1_000, saved: 2_000, market: -3_000 }),
    ];
    expect(growthSourcesSummary(sources, "monthly", "3y")).toBe(
      "December 2026: net worth down $1,000, of which +$2,000 you saved and −$3,000 market and other growth. " +
        "Over the last 3 years: net worth up $2,000, of which +$4,000 you saved and −$2,000 market and other growth.",
    );
    expect(growthSourcesSummary(sources, "monthly")).toMatch(/ Since November 2026: net worth up \$2,000,/);
  });

  it("adds the first period drawn for Rolling 12, without summing the overlap", () => {
    const sources = [
      source({ key: "2021-12", fromYm: "2021-01", toYm: "2021-12", change: 50_000, saved: 30_000, market: 20_000 }),
      source({ key: "2026-12", fromYm: "2026-01", toYm: "2026-12" }),
    ];
    expect(growthSourcesSummary(sources, "rolling12", "5y")).toBe(
      "12 months to December 2026: net worth up $80,000, of which +$60,000 you saved and +$20,000 market and other growth. " +
        "12 months to December 2021: net worth up $50,000, of which +$30,000 you saved and +$20,000 market and other growth.",
    );
  });

  it("says so far for the period running into the month in progress", () => {
    const year = source({ key: "2026", fromYm: "2026-01", toYm: "2026-12" });
    expect(growthSourcesSummary([year], "yearly", "all", "2026-12")).toMatch(/^2026 so far: net worth up/);
    expect(growthSourceDetail(year, "yearly", "2026-12").title).toBe("2026 so far");
    const month = source({ key: "2026-12", fromYm: "2026-12", toYm: "2026-12" });
    expect(growthSourceDetail(month, "monthly", "2026-12").title).toBe("December 2026 so far");
    expect(growthSourceDetail(month, "rolling12", "2026-12").title).toBe("12 months to December 2026 so far");
    expect(growthSourceDetail(month, "monthly", "2027-01").title).toBe("December 2026");
  });

  it("is empty with no periods", () => {
    expect(growthSourcesSummary([], "yearly")).toBe("");
  });
});

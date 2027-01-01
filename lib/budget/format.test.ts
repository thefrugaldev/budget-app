import { describe, expect, it } from "vitest";

import { dayLabel, fmt, fmtPct, fmtSigned, fmtSignedCompact, fmtSignedPct, monthName } from "./format";

describe("fmt", () => {
  it("shows whole dollars once the magnitude clears $100", () => {
    expect(fmt(549_341)).toBe("$549,341");
    expect(fmt(520_000)).toBe("$520,000");
  });

  it("shows cents below $100", () => {
    expect(fmt(4.5)).toBe("$4.50");
    expect(fmt(99.99)).toBe("$99.99");
  });

  it("rounds negatives by magnitude, not sign (the liability cents fix, #195)", () => {
    // Before the Math.abs, every negative fell under `< 100` and rendered cents.
    expect(fmt(-315_000)).toBe("-$315,000");
    expect(fmt(-300_000)).toBe("-$300,000");
    // A small negative still keeps cents — a $12.50 refund reads honestly.
    expect(fmt(-12.5)).toBe("-$12.50");
  });
});

describe("fmtSigned", () => {
  it("signs a gain with + and a loss with a true minus", () => {
    expect(fmtSigned(1_200)).toBe("+$1,200");
    expect(fmtSigned(-300)).toBe("−$300");
    expect(fmtSigned(-12.5)).toBe("−$12.50");
  });

  it("leaves zero unsigned", () => {
    expect(fmtSigned(0)).toBe("$0");
  });
});

describe("fmtSignedPct", () => {
  it("signs a fraction as a percentage to one decimal", () => {
    expect(fmtSignedPct(0.22299)).toBe("+22.3%");
    expect(fmtSignedPct(-0.25)).toBe("−25.0%");
    expect(fmtSignedPct(9.7914)).toBe("+979.1%");
    expect(fmtSignedPct(12.018)).toBe("+1,201.8%");
  });

  it("leaves a change that rounds to zero unsigned", () => {
    expect(fmtSignedPct(0.0004)).toBe("0.0%");
    expect(fmtSignedPct(-0.0004)).toBe("0.0%");
  });

  it("reads a dash when there is nothing to compare against", () => {
    expect(fmtSignedPct(null)).toBe("—");
  });
});

describe("fmtPct", () => {
  it("shows a fraction as a percentage to one decimal", () => {
    expect(fmtPct(0.28449)).toBe("28.4%");
    expect(fmtPct(0)).toBe("0.0%");
    expect(fmtPct(-0.05)).toBe("-5.0%");
  });

  it("groups thousands and never reads negative zero", () => {
    expect(fmtPct(12.018)).toBe("1,201.8%");
    expect(fmtPct(-0.0001)).toBe("0.0%");
  });

  it("doesn't pass a NaN off as 0.0%", () => {
    expect(fmtPct(NaN)).not.toBe("0.0%");
  });

  it("reads a dash when there is nothing to divide by", () => {
    expect(fmtPct(null)).toBe("—");
  });
});

describe("monthName", () => {
  it("names every month of the year in order", () => {
    expect(Array.from({ length: 12 }, (_, i) => monthName(i + 1))).toEqual([
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ]);
  });
});

describe("fmtSignedCompact", () => {
  it("signs a compact amount", () => {
    expect(fmtSignedCompact(152_400)).toBe("+$152K");
    expect(fmtSignedCompact(-48_000)).toBe("−$48K");
    expect(fmtSignedCompact(1_250_000, 1)).toBe("+$1.3M");
  });

  it("reads zero, and anything that rounds to it, unsigned", () => {
    expect(fmtSignedCompact(0)).toBe("$0");
    expect(fmtSignedCompact(-0.3)).toBe("$0");
  });
});

describe("dayLabel", () => {
  const today = new Date("2027-01-01T12:00:00Z");

  it("names today and yesterday, across a year boundary", () => {
    expect(dayLabel("2027-01-01", today)).toBe("Today");
    expect(dayLabel("2026-12-31", today)).toBe("Yesterday");
  });

  it("leaves the year off by default", () => {
    expect(dayLabel("2024-03-29", today)).toBe("Fri, Mar 29");
  });

  it("adds the year to a day in another year when asked, and only then", () => {
    expect(dayLabel("2024-03-29", today, { withOtherYear: true })).toBe("Fri, Mar 29, 2024");
    expect(dayLabel("2026-12-03", today, { withOtherYear: true })).toBe("Thu, Dec 3, 2026");
    const midYear = new Date("2026-12-20T12:00:00Z");
    expect(dayLabel("2026-12-03", midYear, { withOtherYear: true })).toBe("Thu, Dec 3");
  });
});

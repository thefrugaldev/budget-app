import { describe, expect, it } from "vitest";

import {
  compareParamValue,
  growthDefaultRange,
  monthOfYm,
  parseCompareParam, parseMonthParam, parsePeriodParam, parseRangeParam,
  parseYearsBackParam,
} from "./params";

describe("monthOfYm", () => {
  it("reads the calendar month", () => {
    expect(monthOfYm("2026-06")).toBe(6);
    expect(monthOfYm("2019-12")).toBe(12);
  });
});

describe("parseMonthParam", () => {
  it("accepts 1 through 12", () => {
    expect(parseMonthParam("1", 6)).toBe(1);
    expect(parseMonthParam("12", 6)).toBe(12);
  });

  it("falls back when missing or out of range", () => {
    expect(parseMonthParam(null, 6)).toBe(6);
    expect(parseMonthParam("0", 6)).toBe(6);
    expect(parseMonthParam("13", 6)).toBe(6);
  });

  it("falls back on anything that isn't a whole number", () => {
    for (const raw of ["", "abc", "3.5", "-2", " 4", "1e1"]) {
      expect(parseMonthParam(raw, 6)).toBe(6);
    }
  });
});

describe("parseYearsBackParam", () => {
  it("accepts all and whole numbers within range", () => {
    expect(parseYearsBackParam("all", 6, 3)).toBe("all");
    expect(parseYearsBackParam("1", 6, 3)).toBe(1);
    expect(parseYearsBackParam("6", 6, 3)).toBe(6);
  });

  it("clamps a number past the available years", () => {
    expect(parseYearsBackParam("10", 6, 3)).toBe(6);
  });

  it("falls back when missing or malformed", () => {
    expect(parseYearsBackParam(null, 6, 3)).toBe(3);
    expect(parseYearsBackParam("0", 6, "all")).toBe("all");
    expect(parseYearsBackParam("two", 6, 3)).toBe(3);
  });

  it("falls back for any value when there are no prior years", () => {
    expect(parseYearsBackParam("all", 0, 1)).toBe(1);
    expect(parseYearsBackParam("2", 0, 1)).toBe(1);
  });
});

describe("parsePeriodParam", () => {
  it("accepts each period", () => {
    expect(parsePeriodParam("yearly")).toBe("yearly");
    expect(parsePeriodParam("monthly")).toBe("monthly");
    expect(parsePeriodParam("rolling12")).toBe("rolling12");
  });

  it("falls back to yearly", () => {
    expect(parsePeriodParam(null)).toBe("yearly");
    expect(parsePeriodParam("weekly")).toBe("yearly");
    expect(parsePeriodParam("Yearly")).toBe("yearly");
  });
});

describe("parseRangeParam", () => {
  it("accepts each range", () => {
    for (const r of ["1y", "3y", "5y", "all"] as const) expect(parseRangeParam(r, "3y")).toBe(r);
  });

  it("falls back on missing, unknown or malformed values", () => {
    for (const raw of [null, "", "2y", "1Y", "ALL", " 1y", "10y"]) {
      expect(parseRangeParam(raw, "3y")).toBe("3y");
    }
  });
});

describe("growthDefaultRange", () => {
  it("opens Monthly on 3 years, Rolling 12 on 5, and Yearly on everything", () => {
    expect(growthDefaultRange("monthly")).toBe("3y");
    expect(growthDefaultRange("rolling12")).toBe("5y");
    expect(growthDefaultRange("yearly")).toBe("all");
  });
});

describe("parseCompareParam", () => {
  const choosable = [2025, 2024, 2023, 2022, 2021];

  it("defaults to the last 2 years", () => {
    expect(parseCompareParam(null, choosable, true)).toEqual({ kind: "last2" });
    expect(parseCompareParam("nonsense", choosable, true)).toEqual({ kind: "last2" });
  });

  it("reads the range only when it's available", () => {
    expect(parseCompareParam("range", choosable, true)).toEqual({ kind: "range" });
    expect(parseCompareParam("range", choosable, false)).toEqual({ kind: "last2" });
  });

  it("keeps chosen years it can draw, deduplicated, newest first, at most 3", () => {
    expect(parseCompareParam("2022,2024", choosable, true)).toEqual({ kind: "years", years: [2024, 2022] });
    expect(parseCompareParam("2021,2021,1999", choosable, true)).toEqual({ kind: "years", years: [2021] });
    expect(parseCompareParam("2021,2022,2023,2024", choosable, true)).toEqual({ kind: "years", years: [2024, 2023, 2022] });
    expect(parseCompareParam("1999", choosable, true)).toEqual({ kind: "last2" });
  });

  it("round-trips through compareParamValue, with no param for the default", () => {
    expect(compareParamValue({ kind: "last2" })).toBeNull();
    expect(compareParamValue({ kind: "range" })).toBe("range");
    expect(compareParamValue({ kind: "years", years: [2024, 2022] })).toBe("2024,2022");
  });
});

import { describe, expect, it } from "vitest";

import { SAVINGS_SCOPE_NOTE, TRENDS_SECTIONS } from "./catalog";

describe("TRENDS_SECTIONS", () => {
  it("groups the page into Net worth, Spending and Saving, in that order", () => {
    expect(TRENDS_SECTIONS.map((s) => s.title)).toEqual(["Net worth", "Spending", "Saving"]);
  });

  it("places every tracked chart C1–C10 exactly once", () => {
    const ids = TRENDS_SECTIONS.flatMap((s) => s.charts.flatMap((c) => c.id.split("-")));
    expect(ids.sort()).toEqual(["C1", "C10", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9"]);
  });

  it("gives every chart a title, a one-line description and a positive requirement", () => {
    for (const chart of TRENDS_SECTIONS.flatMap((s) => s.charts)) {
      expect(chart.title.length).toBeGreaterThan(0);
      expect(chart.description.length).toBeGreaterThan(0);
      expect(chart.description).not.toContain("\n");
      expect(chart.requirement.ready).toBeGreaterThan(0);
    }
  });
});

describe("savings scope footnote", () => {
  const charts = TRENDS_SECTIONS.flatMap((s) => s.charts);

  it("is on every chart that uses savings, and only those", () => {
    const noted = charts.filter((c) => c.footnote?.startsWith(SAVINGS_SCOPE_NOTE)).map((c) => c.id);
    expect(noted).toEqual(["C4-C5", "C9", "C10"]);
    expect(charts.filter((c) => c.footnote).map((c) => c.id)).toEqual(noted);
  });

  it("names the paycheck contributions it leaves out", () => {
    expect(SAVINGS_SCOPE_NOTE).toMatch(/take-home pay/);
    expect(SAVINGS_SCOPE_NOTE).toMatch(/401\(k\), HSA/);
  });
});

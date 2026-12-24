import { describe, expect, it } from "vitest";

import { TRENDS_SECTIONS } from "./catalog";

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

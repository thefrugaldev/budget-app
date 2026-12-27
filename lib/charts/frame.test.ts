import { describe, expect, it } from "vitest";

import { AXIS_FONT_PX, DEFAULT_PLOT_WIDTH, gutterWidth, labelBudget, plotHeight } from "./frame";
import { textWidth } from "./scale";

describe("plotHeight", () => {
  it("keeps a desktop chart as tall as it used to scale (~275px)", () => {
    expect(plotHeight(930)).toBe(279);
  });

  it("never squashes a phone chart below 180px or stretches a wide one past 280px", () => {
    expect(plotHeight(360)).toBe(180);
    expect(plotHeight(2400)).toBe(280);
  });

  it("gives the unmeasured default width a sensible height", () => {
    expect(plotHeight(DEFAULT_PLOT_WIDTH)).toBeGreaterThanOrEqual(180);
    expect(plotHeight(DEFAULT_PLOT_WIDTH)).toBeLessThanOrEqual(280);
  });
});

describe("gutterWidth", () => {
  it("fits the widest value label with room to spare", () => {
    const labels = ["$0", "-$200K", "$1.45M"];
    expect(gutterWidth(labels)).toBeGreaterThan(textWidth("-$200K", AXIS_FONT_PX));
  });

  it("grows with longer labels so a two-digit tick never clips", () => {
    expect(gutterWidth(["-$1.45M"])).toBeGreaterThan(gutterWidth(["$1M"]));
  });
});

describe("labelBudget", () => {
  const months = ["Jan 2020", "Feb 2020", "Mar 2020", "Dec 2026"];

  it("fits fewer labels on a phone than on a desktop", () => {
    expect(labelBudget(330, months)).toBeLessThan(labelBudget(860, months));
  });

  it("leaves an edge-anchored end label clear of its neighbour", () => {
    // labelStride spaces n labels about innerWidth / n apart; the first starts
    // at 0 and spans a full width, the next is centered: 1.5 widths + the gap.
    const n = labelBudget(330, months);
    const widest = textWidth("Dec 2026", AXIS_FONT_PX);
    expect(330 / n).toBeGreaterThanOrEqual(1.5 * widest + 16);
  });

  it("fits more centered column labels than edge-anchored line labels", () => {
    const years = ["2020", "2021", "2022", "2023", "2024", "2025", "2026"];
    // A phone-width column chart shows every year.
    expect(labelBudget(350, years, { edgeAnchored: false })).toBeGreaterThanOrEqual(7);
    expect(labelBudget(350, years)).toBeLessThan(labelBudget(350, years, { edgeAnchored: false }));
  });

  it("always keeps both ends", () => {
    expect(labelBudget(10, months)).toBe(2);
  });
});

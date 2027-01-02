import { describe, expect, it } from "vitest";

import {
  DOCK_BELOW_WIDTH,
  TOOLTIP_EDGE,
  TOOLTIP_GAP,
  TOOLTIP_MAX_WIDTH,
  tooltipHeight,
  tooltipPlacement,
} from "./tooltip-placement";

const frame = { top: 14, left: 60, right: 900, width: 914, bottom: 280, height: 60 };

describe("tooltipPlacement", () => {
  it("floats right of a slot in the plot's left half, level with the plot's top", () => {
    expect(tooltipPlacement({ ...frame, x: 200 })).toEqual({
      mode: "float",
      side: "right",
      x: 200,
      y: 14,
      maxWidth: TOOLTIP_MAX_WIDTH,
    });
  });

  it("floats left of a slot in the plot's right half", () => {
    const p = tooltipPlacement({ ...frame, x: 700 });
    expect(p).toMatchObject({ mode: "float", side: "left", x: 700, y: 14 });
  });

  it("flips exactly past the plot's midpoint", () => {
    expect(tooltipPlacement({ ...frame, x: 480 })).toMatchObject({ side: "right" });
    expect(tooltipPlacement({ ...frame, x: 481 })).toMatchObject({ side: "left" });
  });

  it("caps the width at the room on its side, so it never runs off the chart", () => {
    const p = tooltipPlacement({ ...frame, left: 40, right: 560, width: 574, x: 300 });
    expect(p).toMatchObject({ side: "right", maxWidth: 574 - 300 - TOOLTIP_GAP - TOOLTIP_EDGE });
    const q = tooltipPlacement({ ...frame, left: 40, right: 560, width: 574, x: 320 });
    expect(q).toMatchObject({ side: "left", maxWidth: 320 - TOOLTIP_GAP - TOOLTIP_EDGE });
  });

  it("keeps the first and last slots on the inward side", () => {
    expect(tooltipPlacement({ ...frame, x: frame.left })).toMatchObject({ side: "right" });
    expect(tooltipPlacement({ ...frame, x: frame.right })).toMatchObject({ side: "left" });
  });

  it("docks below the plot when the chart is narrower than the dock width", () => {
    expect(tooltipPlacement({ ...frame, left: 40, right: 400, width: DOCK_BELOW_WIDTH - 1, x: 100 })).toEqual({
      mode: "dock",
    });
    expect(tooltipPlacement({ ...frame, left: 40, right: 400, width: DOCK_BELOW_WIDTH, x: 100 })).toMatchObject({
      mode: "float",
    });
  });
});

describe("tooltipPlacement vertical fit", () => {
  it("floats while the tooltip fits between the plot's top and the chart's bottom", () => {
    expect(tooltipPlacement({ ...frame, x: 200, height: 266 })).toMatchObject({ mode: "float" });
  });

  it("docks below the plot when the tooltip is taller than that room", () => {
    expect(tooltipPlacement({ ...frame, x: 200, height: 267 })).toEqual({ mode: "dock" });
  });

  it("docks a long table on a shorter chart that would float a short one", () => {
    const shortChart = { ...frame, width: 700, right: 686, bottom: 210 };
    const nineRows = tooltipHeight({
      title: "Nov",
      rows: Array.from({ length: 9 }, (_, i) => ({ key: String(i), label: "A", value: "$1" })),
      footer: { key: "t", label: "Total", value: "$9" },
    });
    expect(tooltipPlacement({ ...shortChart, x: 200, height: nineRows })).toEqual({ mode: "dock" });
    expect(tooltipPlacement({ ...shortChart, x: 200, height: tooltipHeight({ title: "Nov", detail: "$1" }) })).toMatchObject(
      { mode: "float" },
    );
  });
});

describe("tooltipHeight", () => {
  const row = (key: string) => ({ key, label: "A", value: "$1" });

  it("is the padded title line alone with no detail", () => {
    expect(tooltipHeight({ title: "Nov" })).toBe(28);
  });

  it("adds a line per text detail line", () => {
    expect(tooltipHeight({ title: "Nov", detail: "$1" })).toBe(46);
    expect(tooltipHeight({ title: "Nov", detail: "$1\n$2\n$3" })).toBe(78);
  });

  it("adds a line per row with the gaps between them", () => {
    expect(tooltipHeight({ title: "Nov", rows: [row("a"), row("b")] })).toBe(28 + 4 + 32 + 2);
  });

  it("sets the footer below a rule", () => {
    expect(tooltipHeight({ title: "Nov", rows: [row("a")], footer: row("t") })).toBe(28 + 4 + 32 + 2 + 7);
  });

  it("matches the measured 11-row table with a total (254px) within two pixels", () => {
    const h = tooltipHeight({
      title: "Nov",
      rows: Array.from({ length: 11 }, (_, i) => row(String(i))),
      footer: row("t"),
    });
    expect(Math.abs(h - 254)).toBeLessThanOrEqual(2);
  });
});

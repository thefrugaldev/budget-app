import { describe, expect, it } from "vitest";

import { placeEndLabels, spreadLabels } from "./end-labels";

describe("spreadLabels", () => {
  it("leaves labels that are already far enough apart where they are", () => {
    expect(spreadLabels([10, 50, 90], 12, 0, 100)).toEqual([10, 50, 90]);
  });

  it("pushes close labels apart, keeping their order and input positions", () => {
    expect(spreadLabels([50, 48, 52], 12, 0, 100)).toEqual([60, 48, 72]);
  });

  it("pulls labels back up when the lowest would pass the bottom", () => {
    expect(spreadLabels([95, 96, 97], 10, 0, 100)).toEqual([80, 90, 100]);
  });

  it("clamps into range, and stacks from the top past the bottom when they can't all fit", () => {
    expect(spreadLabels([-5, 0, 5], 10, 0, 15)).toEqual([0, 10, 20]);
    expect(spreadLabels([], 10, 0, 100)).toEqual([]);
  });
});

describe("placeEndLabels", () => {
  it("spreads labels that start at the same x", () => {
    expect(placeEndLabels([{ x: 100, width: 30, y: 50 }, { x: 100, width: 30, y: 52 }], 12, 0, 200)).toEqual([50, 62]);
  });

  it("spreads labels in neighbouring slots whose extents overlap", () => {
    // This year's line ends a slot before December's, at 23px a slot, and a
    // four-character label is 26px wide.
    const labels = [
      { x: 277, width: 26, y: 80 },
      { x: 300, width: 26, y: 82 },
    ];
    expect(placeEndLabels(labels, 13, 0, 200)).toEqual([80, 93]);
  });

  it("chains overlaps, so a middle label links its neighbours into one group", () => {
    const labels = [
      { x: 0, width: 20, y: 50 },
      { x: 30, width: 20, y: 51 },
      { x: 15, width: 20, y: 52 },
    ];
    expect(placeEndLabels(labels, 10, 0, 200)).toEqual([50, 60, 70]);
  });

  it("leaves labels that can't touch where they are", () => {
    const labels = [
      { x: 0, width: 20, y: 50 },
      { x: 20, width: 20, y: 50 },
    ];
    expect(placeEndLabels(labels, 10, 0, 200)).toEqual([50, 50]);
    expect(placeEndLabels([], 10, 0, 200)).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";

import { spreadLabels } from "./end-labels";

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

  it("clamps into range and stacks from the top when they can't all fit", () => {
    expect(spreadLabels([-5, 0, 5], 10, 0, 15)).toEqual([0, 10, 20]);
    expect(spreadLabels([], 10, 0, 100)).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";

import { pointAriaLabel } from "./point-label";

describe("pointAriaLabel", () => {
  it("is just the title when there is no detail", () => {
    expect(pointAriaLabel({ title: "June 2026" })).toBe("June 2026");
  });

  it("joins title and detail with a full stop", () => {
    expect(pointAriaLabel({ title: "June 2026", detail: "Up $1,200" })).toBe("June 2026. Up $1,200");
  });

  it("joins detail lines with commas", () => {
    expect(pointAriaLabel({ title: "Apr", detail: "2026 $16,000\n2025 $15,200" })).toBe(
      "Apr. 2026 $16,000, 2025 $15,200",
    );
  });
});

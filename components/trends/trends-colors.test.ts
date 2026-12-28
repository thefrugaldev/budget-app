import { describe, expect, it } from "vitest";

import { TRENDS_COLORS, yearTones } from "./trends-colors";

describe("TRENDS_COLORS", () => {
  it("keeps green and red for up and down only (#236 story 24)", () => {
    const { up, down, ...rest } = TRENDS_COLORS;
    expect(up).toBe("text-chart-2");
    expect(down).toBe("text-chart-3");
    for (const tone of Object.values(rest)) {
      expect(tone).not.toMatch(/chart-[23]\b/);
    }
  });

  it("gives every measure its own tone", () => {
    const tones = Object.values(TRENDS_COLORS);
    expect(new Set(tones).size).toBe(tones.length);
  });
});

describe("yearTones", () => {
  it("leads with the measure's tone, then fades through the neutral ramp", () => {
    expect(yearTones("text-chart-6", 3)).toEqual([
      "text-chart-6",
      "text-muted-foreground",
      "text-muted-foreground/70",
    ]);
  });

  it("keeps the faintest step for years past the ramp, and handles one year", () => {
    expect(yearTones("x", 5).slice(3)).toEqual(["text-muted-foreground/70", "text-muted-foreground/70"]);
    expect(yearTones("x", 1)).toEqual(["x"]);
  });
});

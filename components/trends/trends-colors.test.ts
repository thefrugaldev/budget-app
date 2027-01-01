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
  it("leads with spending plum, then fades through plum at lower strength", () => {
    expect(yearTones(3)).toEqual(["text-chart-6", "text-chart-6/85", "text-chart-6/75"]);
  });

  it("keeps the faintest step for years past the ramp, and handles one year", () => {
    expect(yearTones(5).slice(3)).toEqual(["text-chart-6/75", "text-chart-6/75"]);
    expect(yearTones(1)).toEqual(["text-chart-6"]);
  });

  it("draws the first two years at full strength when asked", () => {
    expect(yearTones(4, 2)).toEqual(["text-chart-6", "text-chart-6", "text-chart-6/85", "text-chart-6/75"]);
  });

  it("never uses a grey tone, so every year reads as spending", () => {
    for (const tone of yearTones(6, 2)) expect(tone).toMatch(/^text-chart-6/);
  });
});

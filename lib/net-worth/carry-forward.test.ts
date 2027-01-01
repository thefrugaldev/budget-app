import { describe, expect, it } from "vitest";

import { carryForwardByMonth } from "./carry-forward";

describe("carryForwardByMonth", () => {
  it("returns no months without snapshots", () => {
    expect(carryForwardByMonth([])).toEqual([]);
  });

  it("carries each account's latest value forward and flags the months it was recorded", () => {
    const months = carryForwardByMonth([
      { accountId: "a", date: "2026-01-10", value: 1 },
      { accountId: "a", date: "2026-01-20", value: 2 }, // the later one in a month wins
      { accountId: "b", date: "2026-02-28", value: 5 },
      { accountId: "a", date: "2026-03-01", value: 3 },
    ]);
    expect(months.map((m) => [m.ym, Object.fromEntries(m.accounts)])).toEqual([
      ["2026-01", { a: { value: 2, recorded: true } }],
      ["2026-02", { a: { value: 2, recorded: false }, b: { value: 5, recorded: true } }],
      ["2026-03", { a: { value: 3, recorded: true }, b: { value: 5, recorded: false } }],
    ]);
  });
});

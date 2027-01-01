import { describe, expect, it } from "vitest";

import type { AccountHistory } from "@/types/net-worth";

import { accountPointDetail } from "./account-point-detail";

const history: AccountHistory = {
  yms: ["2026-08", "2026-09", "2026-10"],
  lines: [
    { accountId: "hysa", values: [1_000, 1_000, 1_500], recorded: [true, false, true] },
    { accountId: "brk", values: [null, 5_000, 4_000], recorded: [false, true, true] },
    { accountId: "mtg", values: [200_000, 199_000, 198_000], recorded: [true, true, true] },
  ],
};
const labels = new Map([
  ["hysa", "HYSA"],
  ["brk", "Brokerage"],
  ["mtg", "Mortgage (owed)"],
]);

describe("accountPointDetail", () => {
  it("lists each account highest first, with its change from the previous recorded month", () => {
    expect(accountPointDetail(history, labels, 2)).toEqual({
      title: "October 2026",
      detail: [
        "Mortgage (owed) $198,000, −$1,000 vs Sep",
        "Brokerage $4,000, −$1,000 vs Sep",
        "HYSA $1,500, +$500 vs Aug",
      ].join("\n"),
    });
  });

  it("says a month without a check-in carried the last value, and names a first record", () => {
    expect(accountPointDetail(history, labels, 1).detail).toBe(
      [
        "Mortgage (owed) $199,000, −$1,000 vs Aug",
        "Brokerage $5,000, first record",
        "HYSA $1,000, carried from Aug",
      ].join("\n"),
    );
  });

  it("leaves out accounts with no value that month", () => {
    expect(accountPointDetail(history, labels, 0).detail).not.toContain("Brokerage");
  });

  it("says so when no account has a value", () => {
    const empty: AccountHistory = { yms: ["2026-08"], lines: [{ accountId: "x", values: [null], recorded: [false] }] };
    expect(accountPointDetail(empty, labels, 0).detail).toBe("No data");
  });
});

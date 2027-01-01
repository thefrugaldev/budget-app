import { describe, expect, it } from "vitest";

import type { Account, Snapshot } from "@/types/net-worth";

import { accountHistorySeries } from "./account-history";
import { monthlyNetWorthSeries } from "./series";
import { signedContribution } from "./valuation";

function account(over: Partial<Account> & Pick<Account, "id" | "class">): Account {
  return { name: over.name ?? over.id, ...over };
}

describe("accountHistorySeries", () => {
  it("returns no months and no lines without snapshots", () => {
    expect(accountHistorySeries([account({ id: "a", class: "asset" })], [])).toEqual({ yms: [], lines: [] });
  });

  it("gives each account one value per month, flagging the months it was recorded", () => {
    const accounts = [account({ id: "hysa", class: "asset", kind: "cash" })];
    const snapshots: Snapshot[] = [
      { accountId: "hysa", date: "2026-01-15", value: 10_000 },
      // Feb skipped: carried forward, not recorded.
      { accountId: "hysa", date: "2026-03-15", value: 12_000 },
    ];
    expect(accountHistorySeries(accounts, snapshots)).toEqual({
      yms: ["2026-01", "2026-02", "2026-03"],
      lines: [{ accountId: "hysa", values: [10_000, 10_000, 12_000], recorded: [true, false, true] }],
    });
  });

  it("starts a line at the account's first snapshot, not at zero", () => {
    const accounts = [account({ id: "old", class: "asset" }), account({ id: "new", class: "asset" })];
    const snapshots: Snapshot[] = [
      { accountId: "old", date: "2026-01-31", value: 5_000 },
      { accountId: "old", date: "2026-03-31", value: 5_500 },
      { accountId: "new", date: "2026-03-03", value: 900 },
    ];
    const { lines } = accountHistorySeries(accounts, snapshots);
    expect(lines[1]).toEqual({ accountId: "new", values: [null, null, 900], recorded: [false, false, true] });
  });

  it("ends a closed account's line at its closing snapshot", () => {
    const accounts = [
      account({ id: "home", class: "asset", kind: "property", closedAt: "2026-02-10" }),
      account({ id: "hysa", class: "asset" }),
    ];
    const snapshots: Snapshot[] = [
      { accountId: "home", date: "2026-01-31", value: 300_000 },
      { accountId: "home", date: "2026-02-10", value: 0 },
      { accountId: "hysa", date: "2026-01-31", value: 1_000 },
      { accountId: "hysa", date: "2026-04-30", value: 2_000 },
    ];
    const home = accountHistorySeries(accounts, snapshots).lines[0];
    expect(home.values).toEqual([300_000, 0, null, null]);
    expect(home.recorded).toEqual([true, true, false, false]);
  });

  it("keeps a liability's value as the positive amount owed", () => {
    const accounts = [account({ id: "mortgage", class: "liability" })];
    const snapshots: Snapshot[] = [{ accountId: "mortgage", date: "2026-01-31", value: 180_000 }];
    expect(accountHistorySeries(accounts, snapshots).lines[0].values).toEqual([180_000]);
  });

  it("ignores snapshots of unknown accounts, including for the month range", () => {
    const accounts = [account({ id: "hysa", class: "asset" })];
    const snapshots: Snapshot[] = [
      { accountId: "gone", date: "2025-06-30", value: 1 },
      { accountId: "hysa", date: "2026-01-31", value: 10 },
    ];
    expect(accountHistorySeries(accounts, snapshots)).toEqual({
      yms: ["2026-01"],
      lines: [{ accountId: "hysa", values: [10], recorded: [true] }],
    });
  });

  it("leaves out accounts with no snapshot and keeps the given order", () => {
    const accounts = [
      account({ id: "b", class: "asset" }),
      account({ id: "none", class: "asset" }),
      account({ id: "a", class: "asset" }),
    ];
    const snapshots: Snapshot[] = [
      { accountId: "a", date: "2026-01-31", value: 1 },
      { accountId: "b", date: "2026-01-31", value: 2 },
    ];
    expect(accountHistorySeries(accounts, snapshots).lines.map((l) => l.accountId)).toEqual(["b", "a"]);
  });

  it("sums, with signs, to the monthly net worth series", () => {
    const accounts = [
      account({ id: "hysa", class: "asset", kind: "cash" }),
      account({ id: "brokerage", class: "asset", kind: "investment" }),
      account({ id: "home", class: "asset", kind: "property", closedAt: "2026-03-05" }),
      account({ id: "mortgage", class: "liability" }),
    ];
    const snapshots: Snapshot[] = [
      { accountId: "hysa", date: "2026-01-03", value: 20_000 },
      { accountId: "home", date: "2026-01-03", value: 400_000 },
      { accountId: "mortgage", date: "2026-01-03", value: 250_000 },
      { accountId: "brokerage", date: "2026-02-03", value: 90_000 },
      { accountId: "home", date: "2026-03-05", value: 0 },
      { accountId: "mortgage", date: "2026-03-05", value: 0 },
      { accountId: "hysa", date: "2026-05-03", value: 170_000 },
    ];
    const history = accountHistorySeries(accounts, snapshots);
    const classOf = new Map(accounts.map((a) => [a.id, a.class]));
    const sums = history.yms.map((ym, i) => ({
      ym,
      net: history.lines.reduce(
        (sum, line) => sum + signedContribution(classOf.get(line.accountId)!, line.values[i] ?? 0),
        0,
      ),
    }));
    expect(sums).toEqual(monthlyNetWorthSeries(accounts, snapshots));
  });
});

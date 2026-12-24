import { describe, expect, it } from "vitest";

import type { Account, NetWorthTotal, Snapshot } from "@/types/net-worth";

import { latestSnapshotDates, monthlyNetWorthSeries, nestEggHistorySeries } from "./series";

function account(over: Partial<Account> & Pick<Account, "id" | "class">): Account {
  return { name: over.name ?? over.id, ...over };
}

describe("monthlyNetWorthSeries", () => {
  it("returns an empty series when there are no snapshots", () => {
    expect(monthlyNetWorthSeries([account({ id: "a", class: "asset" })], [])).toEqual([]);
  });

  it("produces one point per recorded month for a single account", () => {
    const accounts = [account({ id: "hysa", class: "asset" })];
    const snapshots: Snapshot[] = [
      { accountId: "hysa", date: "2026-01-15", value: 10_000 },
      { accountId: "hysa", date: "2026-02-15", value: 11_000 },
    ];
    expect(monthlyNetWorthSeries(accounts, snapshots)).toEqual([
      { ym: "2026-01", net: 10_000 },
      { ym: "2026-02", net: 11_000 },
    ]);
  });

  it("carries a skipped month forward from the last recorded snapshot", () => {
    const accounts = [account({ id: "hysa", class: "asset" })];
    const snapshots: Snapshot[] = [
      { accountId: "hysa", date: "2026-01-15", value: 10_000 },
      // Feb skipped
      { accountId: "hysa", date: "2026-03-15", value: 12_000 },
    ];
    expect(monthlyNetWorthSeries(accounts, snapshots)).toEqual([
      { ym: "2026-01", net: 10_000 },
      { ym: "2026-02", net: 10_000 }, // carried forward, not a gap
      { ym: "2026-03", net: 12_000 },
    ]);
  });

  it("nets accounts by class — assets minus liabilities — with per-account carry-forward", () => {
    const accounts = [
      account({ id: "hysa", class: "asset" }),
      account({ id: "mortgage", class: "liability" }),
    ];
    const snapshots: Snapshot[] = [
      { accountId: "hysa", date: "2026-01-31", value: 500_000 },
      { accountId: "mortgage", date: "2026-01-31", value: 300_000 },
      // Feb: only the mortgage is updated; the asset carries forward.
      { accountId: "mortgage", date: "2026-02-28", value: 297_000 },
    ];
    expect(monthlyNetWorthSeries(accounts, snapshots)).toEqual([
      { ym: "2026-01", net: 200_000 },
      { ym: "2026-02", net: 203_000 }, // 500_000 (carried) − 297_000
    ]);
  });

  it("does not credit an account before its first snapshot", () => {
    const accounts = [
      account({ id: "hysa", class: "asset" }),
      account({ id: "brk", class: "asset" }),
    ];
    const snapshots: Snapshot[] = [
      { accountId: "hysa", date: "2026-01-31", value: 10_000 },
      // brk opened later — no January snapshot
      { accountId: "brk", date: "2026-02-28", value: 5_000 },
    ];
    expect(monthlyNetWorthSeries(accounts, snapshots)).toEqual([
      { ym: "2026-01", net: 10_000 }, // brk not yet counted
      { ym: "2026-02", net: 15_000 },
    ]);
  });

  // The closed-account contract has two sides (see monthlyNetWorthSeries' doc):
  // history is defined purely over snapshots, so closing zeroes an account out
  // only via the final value:0 snapshot the chunk-2 write path records — this
  // function never reads `closedAt`. These two tests pin both sides.

  it("keeps a closed account's history and zeroes it out from its closing snapshot", () => {
    const accounts = [
      account({ id: "hysa", class: "asset" }),
      account({ id: "car", class: "asset", closedAt: "2026-02-28" }),
    ];
    const snapshots: Snapshot[] = [
      { accountId: "hysa", date: "2026-01-31", value: 10_000 },
      { accountId: "car", date: "2026-01-31", value: 8_000 },
      // Car sold in Feb: closing zero snapshot; hysa carries forward.
      { accountId: "car", date: "2026-02-28", value: 0 },
    ];
    expect(monthlyNetWorthSeries(accounts, snapshots)).toEqual([
      { ym: "2026-01", net: 18_000 }, // car still contributes its history
      { ym: "2026-02", net: 10_000 }, // car zeroed by its closing snapshot
    ]);
  });

  it("carries a closed account forward when the write path omitted the closing zero snapshot (chunk-2 invariant)", () => {
    // Documents the dependency: `closedAt` alone does NOT zero the series —
    // absent the value:0 closing snapshot, the last recorded value carries
    // forward. This is why persisting that snapshot is a chunk-2 write invariant.
    const accounts = [
      account({ id: "hysa", class: "asset" }),
      account({ id: "car", class: "asset", closedAt: "2026-02-15" }),
    ];
    const snapshots: Snapshot[] = [
      { accountId: "hysa", date: "2026-01-31", value: 10_000 },
      { accountId: "car", date: "2026-01-31", value: 8_000 },
      { accountId: "hysa", date: "2026-03-31", value: 10_500 },
      // No closing snapshot for `car`.
    ];
    expect(monthlyNetWorthSeries(accounts, snapshots)).toEqual([
      { ym: "2026-01", net: 18_000 },
      { ym: "2026-02", net: 18_000 }, // car's 8_000 carried forward despite closedAt
      { ym: "2026-03", net: 18_500 },
    ]);
  });
});

describe("monthlyNetWorthSeries with imported net-worth totals (#216)", () => {
  const accounts = [
    account({ id: "brokerage", class: "asset" }),
    account({ id: "mortgage", class: "liability" }),
  ];
  // The archive's DebtsEquity history: liability-only, imported.
  const importedMortgage: Snapshot[] = [
    { accountId: "mortgage", date: "2026-01-31", value: 300_000, imported: true },
    { accountId: "mortgage", date: "2026-02-28", value: 299_000, imported: true },
    { accountId: "mortgage", date: "2026-03-31", value: 298_000, imported: true },
  ];
  // First check-in in April records every open account.
  const checkIn: Snapshot[] = [
    { accountId: "brokerage", date: "2026-04-15", value: 500_000 },
    { accountId: "mortgage", date: "2026-04-15", value: 297_000 },
  ];
  const totals: NetWorthTotal[] = [
    { ym: "2025-12", net: 150_000 },
    { ym: "2026-01", net: 160_000 },
    { ym: "2026-02", net: 170_000 },
    { ym: "2026-03", net: 180_000 },
    { ym: "2026-04", net: 999_999 }, // overlaps the first check-in — snapshots win
  ];

  it("uses imported totals before the first check-in, outranking imported liability snapshots", () => {
    expect(monthlyNetWorthSeries(accounts, [...importedMortgage, ...checkIn], totals)).toEqual([
      { ym: "2025-12", net: 150_000 }, // before any snapshot — series extends back
      { ym: "2026-01", net: 160_000 },
      { ym: "2026-02", net: 170_000 },
      { ym: "2026-03", net: 180_000 },
      { ym: "2026-04", net: 203_000 }, // check-in month: 500k − 297k
    ]);
  });

  it("ignores totals from the first check-in month onward", () => {
    const series = monthlyNetWorthSeries(accounts, checkIn, [{ ym: "2026-05", net: 1 }]);
    expect(series).toEqual([{ ym: "2026-04", net: 203_000 }]);
  });

  it("carries the previous total across a gap before the first check-in", () => {
    const sparse = [totals[0], totals[3]]; // Dec and Mar only
    const series = monthlyNetWorthSeries(accounts, [...importedMortgage, ...checkIn], sparse);
    expect(series.map((p) => p.net)).toEqual([150_000, 150_000, 150_000, 180_000, 203_000]);
  });

  it("falls back to the snapshot sum for pre-check-in months before any total", () => {
    const series = monthlyNetWorthSeries(accounts, [...importedMortgage, ...checkIn], [
      { ym: "2026-02", net: 170_000 },
    ]);
    expect(series.map((p) => p.net)).toEqual([-300_000, 170_000, 170_000, 203_000]);
  });

  it("applies totals everywhere when nothing has been checked in yet", () => {
    expect(monthlyNetWorthSeries(accounts, importedMortgage, totals.slice(0, 2))).toEqual([
      { ym: "2025-12", net: 150_000 },
      { ym: "2026-01", net: 160_000 },
      { ym: "2026-02", net: 160_000 }, // carried total, not the liability-only sum
      { ym: "2026-03", net: 160_000 },
    ]);
    expect(monthlyNetWorthSeries([], [], totals.slice(0, 2))).toEqual([
      { ym: "2025-12", net: 150_000 },
      { ym: "2026-01", net: 160_000 },
    ]);
  });

  it("is unchanged when no totals are passed", () => {
    const snapshots = [...importedMortgage, ...checkIn];
    expect(monthlyNetWorthSeries(accounts, snapshots, [])).toEqual(
      monthlyNetWorthSeries(accounts, snapshots),
    );
  });
});

describe("nestEggHistorySeries", () => {
  it("restricts the series to cash + investment assets, dropping property and liabilities", () => {
    const accounts = [
      account({ id: "hysa", class: "asset", kind: "cash" }),
      account({ id: "brokerage", class: "asset", kind: "investment" }),
      account({ id: "house", class: "asset", kind: "property" }),
      account({ id: "mortgage", class: "liability" }),
    ];
    const snapshots: Snapshot[] = [
      { accountId: "hysa", date: "2026-01-31", value: 10_000 },
      { accountId: "brokerage", date: "2026-01-31", value: 40_000 },
      { accountId: "house", date: "2026-01-31", value: 500_000 },
      { accountId: "mortgage", date: "2026-01-31", value: 300_000 },
    ];
    // Only the cash + investment assets count: 10k + 40k, no property, no debt.
    expect(nestEggHistorySeries(accounts, snapshots)).toEqual([{ ym: "2026-01", net: 50_000 }]);
  });

  it("keeps a closed nest-egg account's history, zeroed by its closing snapshot", () => {
    const accounts = [account({ id: "hysa", class: "asset", kind: "cash", closedAt: "2026-02-10" })];
    const snapshots: Snapshot[] = [
      { accountId: "hysa", date: "2026-01-31", value: 10_000 },
      { accountId: "hysa", date: "2026-02-10", value: 0 }, // closing snapshot
    ];
    expect(nestEggHistorySeries(accounts, snapshots)).toEqual([
      { ym: "2026-01", net: 10_000 },
      { ym: "2026-02", net: 0 },
    ]);
  });
});

describe("latestSnapshotDates", () => {
  it("returns the most recent date per account", () => {
    const snapshots: Snapshot[] = [
      { accountId: "a", date: "2026-01-31", value: 1 },
      { accountId: "a", date: "2026-03-31", value: 3 },
      { accountId: "a", date: "2026-02-28", value: 2 },
      { accountId: "b", date: "2026-02-28", value: 9 },
    ];
    expect(latestSnapshotDates(snapshots)).toEqual(
      new Map([
        ["a", "2026-03-31"],
        ["b", "2026-02-28"],
      ]),
    );
  });

  it("is empty for no snapshots (a never-checked-in account is simply absent)", () => {
    expect(latestSnapshotDates([])).toEqual(new Map());
  });
});

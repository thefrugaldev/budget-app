import { describe, expect, it } from "vitest";

import type { Account, Snapshot } from "@/types/net-worth";

import {
  accountLineLabels,
  accountRecordsStartYm,
  accountSelectorGroups,
  defaultAccountSelection,
  hasLiquidHistoryBefore,
  sameAccountSelection,
  toggleAccountSelection,
} from "./account-selection";

const hysa: Account = { id: "hysa", name: "HYSA", class: "asset", kind: "cash", institution: "Bank A" };
const brokerage: Account = { id: "brk", name: "Brokerage", class: "asset", kind: "investment" };
const home: Account = { id: "home", name: "Home", class: "asset", kind: "property" };
const mortgage: Account = { id: "mtg", name: "Mortgage", class: "liability" };
const oldHome: Account = { id: "old", name: "Old home", class: "asset", kind: "property", closedAt: "2024-04-05" };
const combined: Account = { id: "agg", name: "Combined total", class: "asset", kind: "cash", closedAt: "2026-08-01" };
const accounts = [mortgage, oldHome, hysa, home, combined, brokerage];

describe("accountSelectorGroups", () => {
  it("splits open from closed, each sorted by name", () => {
    const { open, closed } = accountSelectorGroups(accounts);
    expect(open.map((a) => a.name)).toEqual(["Brokerage", "Home", "HYSA", "Mortgage"]);
    expect(closed.map((a) => a.name)).toEqual(["Combined total", "Old home"]);
  });

  it("breaks name ties by id, so the order is stable", () => {
    const a: Account = { id: "2", name: "HSA", class: "asset" };
    const b: Account = { id: "1", name: "hsa", class: "asset" };
    expect(accountSelectorGroups([a, b]).open.map((x) => x.id)).toEqual(["1", "2"]);
  });
});

describe("defaultAccountSelection", () => {
  it("shows only open cash and investment accounts under Liquid", () => {
    expect(defaultAccountSelection(accounts, "liquid")).toEqual(["brk", "hysa"]);
  });

  it("adds the open home and liabilities under Including home", () => {
    expect(defaultAccountSelection(accounts, "including-home")).toEqual(["brk", "home", "hysa", "mtg"]);
  });

  it("never includes a closed account", () => {
    for (const basis of ["liquid", "including-home"] as const) {
      expect(defaultAccountSelection(accounts, basis)).not.toContain("old");
      expect(defaultAccountSelection(accounts, basis)).not.toContain("agg");
    }
  });
});

describe("accountLineLabels", () => {
  it("uses the name when it is unique, and marks a liability as owed", () => {
    const labels = accountLineLabels([hysa, mortgage]);
    expect(labels.get("hysa")).toBe("HYSA");
    expect(labels.get("mtg")).toBe("Mortgage (owed)");
  });

  it("tells same-named accounts apart by institution when that differs", () => {
    const labels = accountLineLabels([
      { id: "x", name: "HSA", class: "asset", kind: "cash", institution: "Bank A" },
      { id: "y", name: "HSA ", class: "asset", kind: "cash", institution: "Bank B" },
    ]);
    expect([labels.get("x"), labels.get("y")]).toEqual(["HSA · Bank A", "HSA · Bank B"]);
  });

  it("falls back to the account type when the institution is shared", () => {
    const labels = accountLineLabels([
      { id: "x", name: "HSA", class: "asset", kind: "cash", institution: "Bank A" },
      { id: "y", name: "hsa", class: "asset", kind: "investment", institution: "Bank A" },
    ]);
    expect([labels.get("x"), labels.get("y")]).toEqual(["HSA · Cash", "hsa · Investments"]);
  });

  it("combines institution and type when neither alone tells them apart", () => {
    const labels = accountLineLabels([
      { id: "a", name: "Savings", class: "asset", kind: "cash", institution: "Bank A" },
      { id: "b", name: "Savings", class: "asset", kind: "cash", institution: "Bank B" },
      { id: "c", name: "Savings", class: "asset", kind: "investment", institution: "Bank A" },
    ]);
    expect([labels.get("a"), labels.get("b"), labels.get("c")]).toEqual([
      "Savings · Bank A · Cash",
      "Savings · Bank B · Cash",
      "Savings · Bank A · Investments",
    ]);
  });

  it("numbers accounts that are identical in every way", () => {
    const labels = accountLineLabels([
      { id: "1", name: "Loan", class: "liability" },
      { id: "2", name: "Loan", class: "liability" },
    ]);
    expect([labels.get("1"), labels.get("2")]).toEqual([
      "Loan · No institution · Liability (owed)",
      "Loan · No institution · Liability 2 (owed)",
    ]);
  });
});

describe("accountRecordsStartYm", () => {
  it("is the earliest snapshot among open cash and investment accounts", () => {
    const snapshots: Snapshot[] = [
      { accountId: "agg", date: "2019-05-31", value: 100 }, // closed combined total
      { accountId: "home", date: "2020-01-31", value: 200 }, // property
      { accountId: "mtg", date: "2020-01-31", value: 50 }, // liability
      { accountId: "brk", date: "2026-09-03", value: 10 },
      { accountId: "hysa", date: "2026-08-03", value: 20 },
    ];
    expect(accountRecordsStartYm(accounts, snapshots)).toBe("2026-08");
  });

  it("is null when no open cash or investment account has a snapshot", () => {
    expect(accountRecordsStartYm(accounts, [{ accountId: "home", date: "2020-01-31", value: 1 }])).toBeNull();
  });
});

describe("hasLiquidHistoryBefore", () => {
  it("is true when a closed cash account holds earlier history", () => {
    const snapshots: Snapshot[] = [{ accountId: "agg", date: "2026-06-30", value: 100 }];
    expect(hasLiquidHistoryBefore(accounts, snapshots, "2026-08")).toBe(true);
  });

  it("ignores earlier home and loan history", () => {
    const snapshots: Snapshot[] = [
      { accountId: "home", date: "2020-01-31", value: 200 },
      { accountId: "mtg", date: "2020-01-31", value: 50 },
      { accountId: "hysa", date: "2026-08-03", value: 20 },
    ];
    expect(hasLiquidHistoryBefore(accounts, snapshots, "2026-08")).toBe(false);
  });
});

describe("toggleAccountSelection", () => {
  it("adds an account, keeping selector order", () => {
    expect(toggleAccountSelection(accounts, ["hysa", "brk"], "home", true)).toEqual(["brk", "home", "hysa"]);
  });

  it("can add a closed account, after the open ones", () => {
    expect(toggleAccountSelection(accounts, ["hysa"], "old", true)).toEqual(["hysa", "old"]);
  });

  it("removes an account", () => {
    expect(toggleAccountSelection(accounts, ["brk", "hysa"], "brk", false)).toEqual(["hysa"]);
  });

  it("never removes the last account", () => {
    expect(toggleAccountSelection(accounts, ["hysa"], "hysa", false)).toEqual(["hysa"]);
  });

  it("ignores an unknown id", () => {
    expect(toggleAccountSelection(accounts, ["hysa"], "nope", true)).toEqual(["hysa"]);
  });
});

describe("sameAccountSelection", () => {
  it("matches the same accounts in any order", () => {
    expect(sameAccountSelection(["a", "b"], ["b", "a"])).toBe(true);
  });

  it("differs when an account is added, removed or swapped", () => {
    expect(sameAccountSelection(["a"], ["a", "b"])).toBe(false);
    expect(sameAccountSelection(["a", "b"], ["a"])).toBe(false);
    expect(sameAccountSelection(["a", "b"], ["a", "c"])).toBe(false);
  });

  it("treats a toggle undone as the default again", () => {
    const def = defaultAccountSelection(accounts, "liquid");
    const off = toggleAccountSelection(accounts, def, "hysa", false);
    const back = toggleAccountSelection(accounts, off, "hysa", true);
    expect(sameAccountSelection(off, def)).toBe(false);
    expect(sameAccountSelection(back, def)).toBe(true);
  });
});

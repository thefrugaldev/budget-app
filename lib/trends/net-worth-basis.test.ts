import { describe, expect, it } from "vitest";

import { liabilitiesNote, netWorthView, trendsNetWorthSeries } from "./net-worth-basis";
import type { Account, Snapshot } from "@/types/net-worth";

const account = (over: Partial<Account> & Pick<Account, "id" | "class">): Account => ({ name: over.id, ...over });

// Imported history as one assets total, then check-ins that add a mortgage.
const accounts = [
  account({ id: "history", class: "asset", kind: "cash" }),
  account({ id: "brokerage", class: "asset", kind: "investment" }),
  account({ id: "mortgage", class: "liability" }),
];
const snapshots: Snapshot[] = [
  { accountId: "history", date: "2026-06-30", value: 1_000 },
  { accountId: "history", date: "2026-07-31", value: 1_100 },
  { accountId: "history", date: "2026-08-01", value: 0 },
  { accountId: "brokerage", date: "2026-08-03", value: 1_150 },
  { accountId: "mortgage", date: "2026-08-03", value: 200 },
  { accountId: "brokerage", date: "2026-09-02", value: 1_200 },
  { accountId: "mortgage", date: "2026-09-02", value: 190 },
];

describe("trendsNetWorthSeries", () => {
  const series = trendsNetWorthSeries(accounts, snapshots);

  it("leaves liabilities out of the assets-only series, so the check-in has no false drop", () => {
    expect(series.exclude.map((p) => p.net)).toEqual([1_000, 1_100, 1_150, 1_200]);
  });

  it("subtracts them in the full series, which is the Net worth page's", () => {
    expect(series.include.map((p) => p.net)).toEqual([1_000, 1_100, 950, 1_010]);
  });

  it("covers the same months either way", () => {
    expect(series.exclude.map((p) => p.ym)).toEqual(series.include.map((p) => p.ym));
  });

  it("reports the month liabilities were first recorded", () => {
    expect(series.liabilitiesFromYm).toBe("2026-08");
  });

  it("reports none when there are no liability snapshots", () => {
    const none = trendsNetWorthSeries(accounts.slice(0, 2), snapshots.filter((s) => s.accountId !== "mortgage"));
    expect(none.liabilitiesFromYm).toBeNull();
    expect(none.exclude).toEqual(none.include);
  });

  it("picks the series for a mode and flags assets only while excluding", () => {
    expect(netWorthView(series, "exclude")).toEqual({ series: series.exclude, assetsOnly: true });
    expect(netWorthView(series, "include")).toEqual({ series: series.include, assetsOnly: false });
  });

  it("never flags assets only when there are no liabilities to leave out", () => {
    const none = trendsNetWorthSeries(accounts.slice(0, 2), snapshots.filter((s) => s.accountId !== "mortgage"));
    expect(netWorthView(none, "exclude").assetsOnly).toBe(false);
  });
});

describe("liabilitiesNote", () => {
  it("explains assets only, naming the first liability month", () => {
    expect(liabilitiesNote("exclude", "2026-08")).toBe(
      "Assets only. Liabilities were first recorded in August 2026, so leaving them out keeps every month on the same footing.",
    );
  });

  it("explains the step when liabilities are included", () => {
    expect(liabilitiesNote("include", "2026-08")).toBe(
      "Assets minus liabilities, as on the Net worth page. Liabilities start in August 2026, so the line steps down there.",
    );
  });
});

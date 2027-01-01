import { describe, expect, it } from "vitest";

import type { Account, Snapshot } from "@/types/net-worth";

import {
  isCountedInBasis,
  netWorthBasisNote,
  netWorthBasisSeries,
  netWorthHeadlineForBasis,
  seriesForBasis,
} from "./basis";
import { monthlyNetWorthSeries, nestEggHistorySeries } from "./series";

function account(over: Partial<Account> & Pick<Account, "id" | "class">): Account {
  return { name: over.name ?? over.id, ...over };
}

const noPrices = () => undefined;

const hysa = account({ id: "hysa", class: "asset", kind: "cash", balance: 100_000 });
const brokerage = account({
  id: "brokerage",
  class: "asset",
  kind: "investment",
  holdings: [{ ticker: "VTI", quantity: 1_000, priceOverride: 400 }],
});
const home = account({ id: "home", class: "asset", kind: "property", balance: 500_000 });
const mortgage = account({ id: "mortgage", class: "liability", balance: 300_000 });

describe("isCountedInBasis", () => {
  it("leaves property and liabilities out of liquid, and counts both including home", () => {
    expect(isCountedInBasis(home, "liquid")).toBe(false);
    expect(isCountedInBasis(mortgage, "liquid")).toBe(false);
    expect(isCountedInBasis(home, "including-home")).toBe(true);
    expect(isCountedInBasis(mortgage, "including-home")).toBe(true);
  });

  it("counts cash and investments on both bases", () => {
    for (const basis of ["liquid", "including-home"] as const) {
      expect(isCountedInBasis(hysa, basis)).toBe(true);
      expect(isCountedInBasis(brokerage, basis)).toBe(true);
    }
  });
});

describe("netWorthHeadlineForBasis", () => {
  const accounts = [hysa, brokerage, home, mortgage];

  it("liquid is cash plus investments, with the home and the mortgage not counted", () => {
    expect(netWorthHeadlineForBasis(accounts, noPrices, "liquid")).toEqual({
      basis: "liquid",
      net: 500_000,
      liquidAssets: 500_000,
      property: 500_000,
      assets: 1_000_000,
      liabilities: 300_000,
    });
  });

  it("including home adds the property and subtracts the liabilities", () => {
    const h = netWorthHeadlineForBasis(accounts, noPrices, "including-home");
    expect(h.net).toBe(700_000);
    expect(h.assets).toBe(1_000_000);
    expect(h.liabilities).toBe(300_000);
  });

  it("leaves closed accounts out of every subtotal", () => {
    const sold = account({ id: "sold", class: "asset", kind: "property", balance: 0, closedAt: "2024-04-05" });
    const h = netWorthHeadlineForBasis([hysa, { ...sold, balance: 250_000 }], noPrices, "including-home");
    expect(h.property).toBe(0);
    expect(h.net).toBe(100_000);
  });
});

describe("netWorthBasisSeries", () => {
  // Assets-only history from 2019, then loans and a home recorded from Jan 2020,
  // the home sold (closing $0) in Oct 2020.
  const accounts = [hysa, home, mortgage];
  const snapshots: Snapshot[] = [
    { accountId: "hysa", date: "2019-11-30", value: 150_000 },
    { accountId: "hysa", date: "2019-12-31", value: 160_000 },
    { accountId: "hysa", date: "2020-01-31", value: 168_000 },
    { accountId: "home", date: "2020-01-31", value: 245_000 },
    { accountId: "mortgage", date: "2020-01-31", value: 140_000 },
    { accountId: "home", date: "2020-10-01", value: 0 },
    { accountId: "mortgage", date: "2020-10-31", value: 0 },
  ];
  const series = netWorthBasisSeries(accounts, snapshots);

  it("liquid equals the nest-egg history", () => {
    expect(series.liquid).toEqual(nestEggHistorySeries(accounts, snapshots));
  });

  it("starts including home at the first property or liability snapshot, with no false jump", () => {
    expect(series.homeFromYm).toBe("2020-01");
    expect(series.includingHome[0]).toEqual({ ym: "2020-01", net: 168_000 + 245_000 - 140_000 });
    expect(series.includingHome.some((p) => p.ym < "2020-01")).toBe(false);
  });

  it("is otherwise the full monthly series", () => {
    const full = monthlyNetWorthSeries(accounts, snapshots).filter((p) => p.ym >= "2020-01");
    expect(series.includingHome).toEqual(full);
  });

  it("stops counting a closed home from its closing snapshot", () => {
    const oct = series.includingHome.find((p) => p.ym === "2020-10");
    expect(oct?.net).toBe(168_000);
  });

  it("with no property or liabilities, both bases draw the same history", () => {
    const only = [{ accountId: "hysa", date: "2026-01-31", value: 10 }];
    const s = netWorthBasisSeries([hysa], only);
    expect(s.homeFromYm).toBeNull();
    expect(s.includingHome).toEqual(s.liquid);
  });

  it("seriesForBasis picks the basis's history", () => {
    expect(seriesForBasis(series, "liquid")).toBe(series.liquid);
    expect(seriesForBasis(series, "including-home")).toBe(series.includingHome);
  });
});

describe("netWorthBasisNote", () => {
  it("names what each basis counts", () => {
    expect(netWorthBasisNote("liquid", "2020-01")).toBe(
      "Liquid: cash and investments. Home and debts not counted.",
    );
    expect(netWorthBasisNote("including-home", "2020-01")).toBe(
      "Including home: cash, investments and the home, minus what's owed. Home and loans recorded from Jan 2020.",
    );
  });

  it("omits the start month when nothing has been recorded", () => {
    expect(netWorthBasisNote("including-home", null)).toBe(
      "Including home: cash, investments and the home, minus what's owed.",
    );
  });
});

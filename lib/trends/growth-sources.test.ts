import { describe, expect, it } from "vitest";

import type { Category, Transaction } from "@/types/budget";
import type { NetWorthPoint } from "@/types/net-worth";

import { growthSources, monthlyFlows } from ".";

const groceries: Category = { id: "groc", name: "Groceries", kind: "expense", activeFrom: "2019-01" };
const hysa: Category = { id: "hysa", name: "HYSA", kind: "savings", activeFrom: "2019-01" };
const cats = [groceries, hysa];

let seq = 0;
const tx = (categoryId: string, date: string, amount: number): Transaction => ({
  id: `t${++seq}`,
  categoryId,
  date,
  amount,
});

/** Dense monthly series from `startYm`, one value per month. */
function series(startYm: string, nets: number[]): NetWorthPoint[] {
  const [y, m] = startYm.split("-").map(Number);
  return nets.map((net, i) => {
    const d = new Date(Date.UTC(y, m - 1 + i, 1));
    return { ym: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`, net };
  });
}

describe("growthSources", () => {
  it("returns nothing without budget history to split against", () => {
    expect(growthSources(series("2025-01", [1, 2, 3]), [], "monthly")).toEqual([]);
  });

  it("splits each month's change into saved and market", () => {
    const flows = monthlyFlows(
      [tx("hysa", "2026-02-01", 100), tx("hysa", "2026-03-01", 50), tx("groc", "2026-03-05", 999)],
      cats,
      "2026-03",
    );
    expect(growthSources(series("2026-01", [1_000, 1_150, 1_100]), flows, "monthly")).toEqual([
      { key: "2026-02", fromYm: "2026-02", toYm: "2026-02", change: 150, saved: 100, market: 50 },
      { key: "2026-03", fromYm: "2026-03", toYm: "2026-03", change: -50, saved: 50, market: -100 },
    ]);
  });

  it("counts signed withdrawals as negative saving", () => {
    const flows = monthlyFlows([tx("hysa", "2026-02-01", -300)], cats, "2026-02");
    expect(growthSources(series("2026-01", [1_000, 800]), flows, "monthly")).toEqual([
      { key: "2026-02", fromYm: "2026-02", toYm: "2026-02", change: -200, saved: -300, market: 100 },
    ]);
  });

  it("starts the split at the first budget month when net worth reaches further back", () => {
    // Net worth from Oct 2019; budget history from Jan 2020.
    const nw = series("2019-10", [100, 200, 300, 400, 450]);
    const flows = monthlyFlows([tx("hysa", "2020-01-10", 40), tx("hysa", "2020-02-10", 10)], cats, "2020-02");
    expect(growthSources(nw, flows, "monthly").map((g) => [g.key, g.change, g.saved])).toEqual([
      ["2020-01", 100, 40],
      ["2020-02", 50, 10],
    ]);
  });

  it("skips the first net-worth month, which has no prior month to change from", () => {
    // Budget history starts before net worth does.
    const flows = monthlyFlows([tx("hysa", "2025-06-01", 10)], cats, "2026-02");
    expect(growthSources(series("2026-01", [500, 600]), flows, "monthly").map((g) => g.key)).toEqual([
      "2026-02",
    ]);
  });

  it("treats a month with no savings as all market", () => {
    const flows = monthlyFlows([tx("groc", "2026-01-05", 10)], cats, "2026-02");
    expect(growthSources(series("2026-01", [500, 600]), flows, "monthly")[0]).toMatchObject({
      saved: 0,
      market: 100,
    });
  });

  it("sums calendar years, bounding a partial first and latest year by their data", () => {
    // Net worth Dec 2024 – Mar 2026; budget from Jan 2025.
    const nw = series("2024-12", [1_000, ...Array.from({ length: 15 }, (_, i) => 1_100 + 100 * i)]);
    const flows = monthlyFlows(
      [tx("hysa", "2025-01-01", 600), tx("hysa", "2025-12-01", 600), tx("hysa", "2026-02-01", 50)],
      cats,
      "2026-03",
    );
    expect(growthSources(nw, flows, "yearly")).toEqual([
      // Dec 2024 (1,000) → Dec 2025 (2,200)
      { key: "2025", fromYm: "2025-01", toYm: "2025-12", change: 1_200, saved: 1_200, market: 0 },
      // Dec 2025 (2,200) → Mar 2026 (2,500)
      { key: "2026", fromYm: "2026-01", toYm: "2026-03", change: 300, saved: 50, market: 250 },
    ]);
  });

  it("sums each full run of 12 months for the rolling view", () => {
    // 14 months of +10 each, saving 4 a month.
    const nw = series("2025-01", Array.from({ length: 15 }, (_, i) => 10 * i));
    const yms = series("2025-02", Array(14).fill(0)).map((p) => p.ym);
    const flows = monthlyFlows(yms.map((ym) => tx("hysa", `${ym}-01`, 4)), cats, "2026-03");
    expect(growthSources(nw, flows, "rolling12")).toEqual([
      { key: "2026-01", fromYm: "2025-02", toYm: "2026-01", change: 120, saved: 48, market: 72 },
      { key: "2026-02", fromYm: "2025-03", toYm: "2026-02", change: 120, saved: 48, market: 72 },
      { key: "2026-03", fromYm: "2025-04", toYm: "2026-03", change: 120, saved: 48, market: 72 },
    ]);
  });

  it("gives no rolling periods until 12 months are covered", () => {
    const flows = monthlyFlows([tx("hysa", "2026-01-01", 1)], cats, "2026-06");
    expect(growthSources(series("2026-01", [1, 2, 3, 4, 5, 6]), flows, "rolling12")).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";

import type { Category, CategoryTarget, Transaction } from "@/types/budget";

import { monthlyFlows, savingsRateByYear, trailingFlows } from ".";

const groceries: Category = { id: "groc", name: "Groceries", kind: "expense", activeFrom: "2025-01" };
const hysa: Category = { id: "hysa", name: "HYSA", kind: "savings", activeFrom: "2025-01" };
// Legacy recurring source with no pay cadence: full monthly baseline for past
// months, day-pro-rated for the current month.
const salary: Category = {
  id: "salary",
  name: "Salary",
  kind: "income",
  activeFrom: "2025-01",
  incomeFrequency: "recurring",
};
const cats = [groceries, hysa, salary];
const targets: CategoryTarget[] = [{ categoryId: "salary", monthly: 1000, effectiveFrom: "2025-01" }];

let seq = 0;
const tx = (categoryId: string, date: string, amount: number): Transaction => ({
  id: `t${++seq}`,
  categoryId,
  date,
  amount,
});

describe("trailingFlows", () => {
  const points = monthlyFlows(
    Array.from({ length: 15 }, (_, i) => {
      const d = new Date(Date.UTC(2025, i, 5));
      return tx("groc", d.toISOString().slice(0, 10), i + 1);
    }),
    cats,
    "2026-03",
  );

  it("returns the last 12 months, oldest first", () => {
    const last = trailingFlows(points);
    expect(last).toHaveLength(12);
    expect(last[0].ym).toBe("2025-04");
    expect(last[11]).toEqual({ ym: "2026-03", spent: 15, saved: 0 });
  });

  it("returns what exists when history is shorter", () => {
    expect(trailingFlows(points.slice(0, 3))).toHaveLength(3);
  });
});

describe("savingsRateByYear", () => {
  const transactions = [
    tx("groc", "2025-02-01", 500),
    tx("hysa", "2025-03-31", 3000),
    tx("hysa", "2025-09-30", -600), // withdrawal nets out
    tx("salary", "2025-12-20", 2000), // bonus receipt counts as income
    tx("hysa", "2026-01-31", 250),
  ];
  const today = new Date("2026-02-14T12:00:00Z");
  const points = monthlyFlows(transactions, cats, "2026-02");

  it("uses saved ÷ gross income (baseline + receipts), paycheck/pro-rate aware for the current year", () => {
    const rows = savingsRateByYear(points, [salary], targets, transactions, today);
    // 2025: 12 × 1000 baseline + 2000 bonus = 14000; saved 3000 − 600 = 2400.
    expect(rows[0]).toEqual({ year: 2025, saved: 2400, income: 14000, rate: 2400 / 14000 });
    // 2026: Jan 1000 + Feb pro-rated 14/28 × 1000 = 1500; saved 250.
    expect(rows[1]).toEqual({ year: 2026, saved: 250, income: 1500, rate: 250 / 1500 });
  });

  it("reports a null rate when a year has no income", () => {
    const rows = savingsRateByYear(points, [], [], transactions, today);
    expect(rows.every((r) => r.rate === null && r.income === 0)).toBe(true);
  });
});

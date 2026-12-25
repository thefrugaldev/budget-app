import { describe, expect, it } from "vitest";

import type { Category, CategoryTarget, Transaction } from "@/types/budget";

import { monthlyFlows, rollingFlows, savingsRateByYear } from ".";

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

describe("rollingFlows", () => {
  const point = (ym: string, spent: number, saved: number) => ({ ym, spent, saved });
  const months = Array.from({ length: 14 }, (_, i) => {
    const ym = `${2025 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
    return point(ym, i + 1, 10 * (i + 1));
  });

  it("sums each trailing 12 months, starting at the first full window", () => {
    const rolled = rollingFlows(months);
    expect(rolled.map((p) => p.ym)).toEqual(["2025-12", "2026-01", "2026-02"]);
    expect(rolled[0]).toEqual({ ym: "2025-12", spent: 78, saved: 780 }); // 1..12
    expect(rolled[2]).toEqual({ ym: "2026-02", spent: 102, saved: 1020 }); // 3..14
  });

  it("is empty when history is shorter than one window", () => {
    expect(rollingFlows(months.slice(0, 11))).toEqual([]);
  });

  it("takes a shorter window", () => {
    expect(rollingFlows(months.slice(0, 3), 2)).toEqual([
      point("2025-02", 3, 30),
      point("2025-03", 5, 50),
    ]);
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

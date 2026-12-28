import { describe, expect, it } from "vitest";

import type { Category, Transaction } from "@/types/budget";

import {
  expensesByYear,
  monthlyExpensesByYear,
  monthlyFlows,
  runningExpensesByYear,
  throughReference,
} from ".";

const groceries: Category = { id: "groc", name: "Groceries", kind: "expense", activeFrom: "2024-01" };
const hysa: Category = { id: "hysa", name: "HYSA", kind: "savings", activeFrom: "2024-01" };
const salary: Category = { id: "salary", name: "Salary", kind: "income", activeFrom: "2024-01" };
const cats = [groceries, hysa, salary];

let seq = 0;
const tx = (categoryId: string, date: string, amount: number): Transaction => ({
  id: `t${++seq}`,
  categoryId,
  date,
  amount,
});

describe("expensesByYear", () => {
  const points = monthlyFlows(
    [
      tx("groc", "2024-02-10", 100), // partial first year (Feb start)
      tx("groc", "2024-06-10", 200),
      tx("groc", "2024-11-10", 300),
      tx("hysa", "2024-06-30", 999), // savings never counts as spending
      tx("groc", "2025-01-10", 50),
      tx("groc", "2025-06-10", 60),
      tx("groc", "2025-07-10", 70),
      tx("groc", "2026-03-10", 80), // latest year, in progress
    ],
    cats,
    "2026-04",
  );

  it("totals full year and Jan–through-month for every year", () => {
    expect(expensesByYear(points, 6)).toEqual([
      { year: 2024, fullYear: 600, throughMonth: 300 },
      { year: 2025, fullYear: 180, throughMonth: 110 },
      { year: 2026, fullYear: 80, throughMonth: 80 },
    ]);
  });

  it("through December equals the full year", () => {
    for (const row of expensesByYear(points, 12)) expect(row.throughMonth).toBe(row.fullYear);
  });

  it("returns [] for an empty series", () => {
    expect(expensesByYear([], 6)).toEqual([]);
  });
});

describe("monthly and running expenses by year", () => {
  const points = monthlyFlows(
    [
      tx("groc", "2023-12-10", 10),
      tx("groc", "2024-01-10", 100),
      tx("groc", "2024-03-10", 50),
      tx("groc", "2025-01-10", 20),
      tx("groc", "2025-02-10", 30),
      tx("groc", "2026-01-10", 40),
      tx("groc", "2026-02-10", -5), // net refund month
    ],
    cats,
    "2026-03",
  );

  it("running totals cover all years by default and stop after the latest month", () => {
    const series = runningExpensesByYear(points, 3);
    expect(runningExpensesByYear(points).map((s) => s.year)).toEqual([2023, 2024, 2025, 2026]);
    expect(series.map((s) => s.year)).toEqual([2024, 2025, 2026]);
    expect(series[0].values).toEqual([100, 100, 150, 150, 150, 150, 150, 150, 150, 150, 150, 150]);
    expect(series[2].values).toEqual([40, 35, 35, null, null, null, null, null, null, null, null, null]);
  });

  it("monthly matrix covers all years by default; months before the series start are 0", () => {
    const series = monthlyExpensesByYear(points);
    expect(series.map((s) => s.year)).toEqual([2023, 2024, 2025, 2026]);
    expect(series[0].values).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 10]);
    expect(series[3].values.slice(0, 4)).toEqual([40, -5, 0, null]);
  });

  it("honors an explicit year count, including one larger than history", () => {
    expect(monthlyExpensesByYear(points, 2).map((s) => s.year)).toEqual([2025, 2026]);
    expect(runningExpensesByYear(points, 10).map((s) => s.year)).toEqual([2023, 2024, 2025, 2026]);
  });

  it("returns [] for an empty series", () => {
    expect(runningExpensesByYear([])).toEqual([]);
    expect(monthlyExpensesByYear([])).toEqual([]);
  });
});

describe("throughReference", () => {
  const row = (year: number) => ({ year, fullYear: 1_000, throughMonth: 400 });

  it("marks a past year at its Jan–through-month total", () => {
    expect(throughReference(row(2025), 4, "2020-01", "2026-11")).toBe(400);
  });

  it("draws no marker on any year when through is December (story 37)", () => {
    for (const year of [2020, 2025, 2026]) {
      expect(throughReference(row(year), 12, "2020-01", "2026-11")).toBeNull();
    }
  });

  it("marks the latest year only when the span stops short of its last recorded month", () => {
    expect(throughReference(row(2026), 4, "2020-01", "2026-11")).toBe(400);
    expect(throughReference(row(2026), 11, "2020-01", "2026-11")).toBeNull();
    expect(throughReference(row(2026), 11, "2020-01", "2026-12")).toBe(400);
  });

  it("draws no marker on a first year whose data starts after the span", () => {
    expect(throughReference(row(2020), 3, "2020-05", "2026-11")).toBeNull();
    expect(throughReference(row(2020), 5, "2020-05", "2026-11")).toBe(400);
  });
});

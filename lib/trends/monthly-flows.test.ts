import { describe, expect, it } from "vitest";

import type { Category, Transaction } from "@/types/budget";

import { monthlyFlows } from ".";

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

describe("monthlyFlows", () => {
  it("spans first expense/savings month through endYm continuously, ignoring income", () => {
    const points = monthlyFlows(
      [
        tx("salary", "2024-01-15", 5000), // income doesn't start the series
        tx("groc", "2024-03-02", 100),
        tx("hysa", "2024-05-31", 400),
        tx("groc", "2024-05-10", -20), // refund nets out
      ],
      cats,
      "2024-06",
    );
    expect(points).toEqual([
      { ym: "2024-03", spent: 100, saved: 0 },
      { ym: "2024-04", spent: 0, saved: 0 },
      { ym: "2024-05", spent: -20, saved: 400 },
      { ym: "2024-06", spent: 0, saved: 0 },
    ]);
  });

  it("ignores activity after endYm and returns [] without any flow activity", () => {
    expect(monthlyFlows([tx("groc", "2024-08-01", 50)], cats, "2024-06")).toEqual([]);
    expect(monthlyFlows([tx("salary", "2024-01-01", 50)], cats, "2024-06")).toEqual([]);
  });
});

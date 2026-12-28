import { describe, expect, it } from "vitest";

import type { Category, CategoryKind } from "@/types/budget";

import { groupPickerCategories, hasCategoryEndedBy } from "./picker-groups";

const cat = (
  id: string,
  kind: CategoryKind,
  activeUntil?: string,
): Category => ({
  id,
  name: id,
  kind,
  activeFrom: "2020-01",
  ...(activeUntil ? { activeUntil } : {}),
});

const NOW = "2026-12";
const categories = [
  cat("Baby", "expense", "2021-11"),
  cat("Grocery", "expense"),
  cat("Ally", "savings"),
  cat("Bitcoin", "savings", "2021-03"),
  cat("Vanguard", "savings"),
  cat("Paycheck", "income"),
];

const shape = (groups: ReturnType<typeof groupPickerCategories>) =>
  groups.map((g) => [g.label, g.items.map((c) => c.id)]);

describe("hasCategoryEndedBy", () => {
  it("is false with no end date, or an end date this month or later", () => {
    expect(hasCategoryEndedBy(cat("a", "expense"), NOW)).toBe(false);
    expect(hasCategoryEndedBy(cat("a", "expense", "2026-12"), NOW)).toBe(false);
    expect(hasCategoryEndedBy(cat("a", "expense", "2027-03"), NOW)).toBe(false);
  });

  it("is true once the last active month is behind", () => {
    expect(hasCategoryEndedBy(cat("a", "expense", "2026-11"), NOW)).toBe(true);
  });
});

describe("groupPickerCategories", () => {
  it("group mode: live categories by kind, ended ones in a trailing Ended group", () => {
    expect(
      shape(groupPickerCategories(categories, { query: "", currentMonth: NOW, mode: "group" })),
    ).toEqual([
      ["Expenses", ["Grocery"]],
      ["Savings", ["Ally", "Vanguard"]],
      ["Income", ["Paycheck"]],
      ["Ended", ["Baby", "Bitcoin"]],
    ]);
  });

  it("group mode: search reaches ended categories", () => {
    expect(
      shape(groupPickerCategories(categories, { query: "BIT", currentMonth: NOW, mode: "group" })),
    ).toEqual([["Ended", ["Bitcoin"]]]);
  });

  it("hide mode: drops ended categories and never emits an Ended group", () => {
    expect(
      shape(groupPickerCategories(categories, { query: "", currentMonth: NOW, mode: "hide" })),
    ).toEqual([
      ["Expenses", ["Grocery"]],
      ["Savings", ["Ally", "Vanguard"]],
      ["Income", ["Paycheck"]],
    ]);
  });

  it("hide mode: a kept ended category stays in its kind group", () => {
    expect(
      shape(
        groupPickerCategories(categories, {
          query: "",
          currentMonth: NOW,
          mode: "hide",
          keepIds: ["Bitcoin", undefined],
        }),
      ),
    ).toEqual([
      ["Expenses", ["Grocery"]],
      ["Savings", ["Ally", "Bitcoin", "Vanguard"]],
      ["Income", ["Paycheck"]],
    ]);
  });

  it("drops empty groups when nothing matches", () => {
    expect(
      groupPickerCategories(categories, { query: "zzz", currentMonth: NOW, mode: "group" }),
    ).toEqual([]);
  });

  it("a category ending this month is still live", () => {
    const ending = [cat("Bottles", "expense", NOW)];
    expect(
      shape(groupPickerCategories(ending, { query: "", currentMonth: NOW, mode: "hide" })),
    ).toEqual([["Expenses", ["Bottles"]]]);
  });
});

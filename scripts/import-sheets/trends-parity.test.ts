import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import ExcelJS from "exceljs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { startMemoryMongo, type MemoryMongo } from "../../test/memory-mongo";
import type { SheetExport } from "./sheet-export";
import {
  archiveExplanations,
  compareTrends,
  formatSummary,
  loadTrendsInputs,
  runTrendsParity,
  type TrendsExplanation,
} from "./trends-parity";

const nw = (pairs: [string, number][]) => pairs.map(([ym, net]) => ({ ym, net }));
const sheetOf = (months: SheetExport["months"], columns = { expenses: false, savings: false }): SheetExport => ({
  file: "MF Net Worth Export.xlsx",
  columns,
  months,
});

describe("compareTrends (pure)", () => {
  // Dec 2024 – Jan 2026 on both sides.
  const months = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.UTC(2024, 11 + i, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  });
  const series = nw(months.map((ym, i) => [ym, 1_000 + 100 * i]));
  const flows = months.slice(1).map((ym) => ({ ym, spent: 50, saved: 20 }));
  const matching = sheetOf(
    series.map((p, i) => ({ ym: p.ym, net: p.net, expenses: i === 0 ? 0 : 50, savings: i === 0 ? 0 : 20 })),
    { expenses: true, savings: true },
  );

  it("finds nothing to report when the app matches the export", () => {
    const report = compareTrends({ series, flows, sheet: matching, explanations: [] });
    expect(report.range).toEqual(["2024-12", "2026-01"]);
    expect(report.explained).toEqual([]);
    expect(report.unexplained).toEqual([]);
    expect(report.checked).toEqual({
      "net-worth": 14,
      "net-worth-change": 13,
      // Jan 2026 vs Jan 2025, and Dec 2025 vs Dec 2024.
      "same-month-growth": 2,
      // 2025 (Dec 2024 → Dec 2025) and 2026 (Dec 2025 → Jan 2026).
      "growth-change": 2,
      "expenses-month": 14,
      "expenses-year": 3,
      "savings-month": 14,
      "savings-year": 3,
    });
    expect(report.notCompared).toEqual(["savings rate (app definition: saved ÷ gross income)"]);
  });

  it("reports a net-worth difference, and the changes it ripples into, as unexplained", () => {
    const sheet = sheetOf(series.map((p) => ({ ym: p.ym, net: p.ym === "2025-06" ? p.net + 1 : p.net })));
    const report = compareTrends({ series, flows, sheet, explanations: [] });
    expect(report.unexplained.map((d) => [d.metric, d.period, d.deltaCents])).toEqual([
      ["net-worth", "2025-06", -100],
      ["net-worth-change", "2025-06", -100],
      ["net-worth-change", "2025-07", 100],
    ]);
  });

  it("ignores sub-cent differences", () => {
    const sheet = sheetOf(series.map((p) => ({ ym: p.ym, net: p.net + 0.004 })));
    expect(compareTrends({ series, flows, sheet, explanations: [] }).unexplained).toEqual([]);
  });

  it("only compares through the export's last month", () => {
    const longer = [...series, { ym: "2026-02", net: 99_999 }];
    const report = compareTrends({ series: longer, flows, sheet: matching, explanations: [] });
    expect(report.unexplained).toEqual([]);
    expect(report.checked["net-worth"]).toBe(14);
  });

  it("counts a month the app doesn't cover as zero net worth", () => {
    const sheet = sheetOf([{ ym: "2024-11", net: 900 }, ...matching.months]);
    const report = compareTrends({ series, flows, sheet, explanations: [] });
    expect(report.unexplained.map((d) => [d.metric, d.period, d.actual])).toEqual([["net-worth", "2024-11", 0]]);
  });

  it("explains a budget difference with a matching reason, for the month and its year", () => {
    const sheet = sheetOf(
      matching.months.map((m) => (m.ym === "2025-03" ? { ...m, expenses: 80 } : m)),
      { expenses: true, savings: true },
    );
    const explanations: TrendsExplanation[] = [
      { period: "2025-03", metrics: ["expenses-month", "expenses-year"], reason: "reclassified as savings" },
    ];
    const report = compareTrends({ series, flows, sheet, explanations });
    expect(report.unexplained).toEqual([]);
    expect(report.explained.map((d) => [d.metric, d.period, d.reasons])).toEqual([
      ["expenses-month", "2025-03", ["reclassified as savings"]],
      ["expenses-year", "2025", ["reclassified as savings"]],
    ]);
  });

  it("doesn't let a reason scoped to other metrics explain a difference", () => {
    const sheet = sheetOf(series.map((p) => ({ ym: p.ym, net: p.ym === "2024-12" ? 0 : p.net })));
    const explanations: TrendsExplanation[] = [{ period: "2024-12", metrics: ["expenses-month"], reason: "n/a" }];
    expect(compareTrends({ series, flows, sheet, explanations }).unexplained[0]).toMatchObject({
      metric: "net-worth",
      period: "2024-12",
      reasons: [],
    });
  });

  it("lists the budget columns it couldn't compare", () => {
    const report = compareTrends({ series, flows, sheet: sheetOf(matching.months.map(({ ym, net }) => ({ ym, net }))), explanations: [] });
    expect(report.notCompared).toEqual([
      "savings rate (app definition: saved ÷ gross income)",
      'expenses (no "Expenses" column in the export)',
      'savings (no "Savings" column in the export)',
    ]);
    expect(report.checked["expenses-month"]).toBeUndefined();
  });

  it("handles an empty export", () => {
    const report = compareTrends({ series, flows, sheet: sheetOf([]), explanations: [] });
    expect(report.range).toBeNull();
    expect(report.checked).toEqual({});
  });
});

describe("archiveExplanations (pure)", () => {
  it("places each override in its cell's month, scoped to budget metrics, plus explicit entries", () => {
    const explanations = archiveExplanations({
      overrides: {
        refundKeywords: [],
        cells: {
          "2021.xlsx!2021!D7": [{ line: 2, action: "skip", reason: "duplicate line" }],
          "2021.xlsx!2021!Z9": [{ line: 1, action: "skip", reason: "no reconciliation cell" }],
        },
      },
      reconciliation: { cells: [{ ref: "2021.xlsx!2021!D7", category: "Groceries", month: 3, status: "exact", cellValueCents: 0, sumCents: 0, deltaCents: 0, autoFlippedLines: [] }] },
      extra: [{ period: "2022", reason: "known" }],
    });
    expect(explanations).toEqual([
      {
        period: "2021-03",
        metrics: ["expenses-month", "expenses-year", "savings-month", "savings-year"],
        reason: "override skip at 2021.xlsx!2021!D7: duplicate line",
      },
      { period: "2022", reason: "known" },
    ]);
  });
});

describe("formatSummary", () => {
  it("prints counts and periods but never amounts", () => {
    const text = formatSummary(
      {
        file: "x.xlsx",
        range: ["2025-01", "2025-02"],
        checked: { "net-worth": 2 },
        notCompared: ["savings rate"],
        explained: [],
        unexplained: [{ metric: "net-worth", period: "2025-02", expected: 123_456.78, actual: 1, deltaCents: -1, reasons: [] }],
      },
      "budget",
      "/r.json",
    );
    expect(text).toContain("net-worth: 2 checked, 1 match, 0 explained, 1 unexplained");
    expect(text).toContain("[net-worth] 2025-02");
    expect(text).not.toMatch(/123|456/);
  });
});

describe("loadTrendsInputs + runTrendsParity (against a database)", () => {
  const HH = "hh1";
  const NOW = new Date("2026-07-09T00:00:00Z");
  let mongo: MemoryMongo;
  const coll = (name: string) => mongo.db.collection<{ _id: string } & Record<string, unknown>>(name);

  beforeAll(async () => {
    mongo = await startMemoryMongo();
  }, 60_000);
  afterAll(async () => {
    await mongo?.stop();
  });
  beforeEach(async () => {
    await mongo.reset();
    await coll("households").insertOne({ _id: HH, createdAt: NOW });
    await coll("accounts").insertMany([
      { _id: "agg", householdId: HH, name: "Assets (aggregate history)", class: "asset", kind: "cash", importRef: "a", createdAt: NOW },
      { _id: "loan", householdId: HH, name: "Mortgage", class: "liability", createdAt: NOW },
      { _id: "other", householdId: "hh-other", name: "Not ours", class: "asset", kind: "cash", createdAt: NOW },
    ]);
    await coll("snapshots").insertMany([
      { _id: "s1", householdId: HH, accountId: "agg", date: "2026-01-31", value: 1_500, createdAt: NOW },
      { _id: "s2", householdId: HH, accountId: "loan", date: "2026-01-31", value: 500, createdAt: NOW },
      { _id: "s3", householdId: HH, accountId: "agg", date: "2026-02-28", value: 1_700, createdAt: NOW },
      { _id: "s4", householdId: "hh-other", accountId: "other", date: "2026-02-28", value: 9_999, createdAt: NOW },
    ]);
    await coll("categories").insertMany([
      { _id: "groc", householdId: HH, name: "Groceries", kind: "expense", activeFrom: "2026-01" },
      { _id: "hysa", householdId: HH, name: "HYSA", kind: "savings", activeFrom: "2026-01" },
    ]);
    await coll("transactions").insertMany([
      { _id: "t1", householdId: HH, categoryId: "groc", date: "2026-02-10", amount: 30, createdAt: NOW },
      { _id: "t2", householdId: HH, categoryId: "hysa", date: "2026-02-28", amount: 100, createdAt: NOW },
    ]);
  });

  it("reads the household's net-worth series and flows through the app's mappers", async () => {
    const { series, flows } = await loadTrendsInputs(mongo.db, HH, "2026-02");
    expect(series).toEqual([
      { ym: "2026-01", net: 1_000 },
      { ym: "2026-02", net: 1_200 },
    ]);
    expect(flows).toEqual([{ ym: "2026-02", spent: 30, saved: 100 }]);
  });

  async function archiveWith(rows: unknown[][]): Promise<string> {
    const dir = mkdtempSync(join(tmpdir(), "trends-parity-"));
    mkdirSync(join(dir, "import", "reports"), { recursive: true });
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Sheet1");
    for (const r of rows) ws.addRow(r);
    writeFileSync(join(dir, "MF Net Worth Export.xlsx"), Buffer.from(await wb.xlsx.writeBuffer()));
    return dir;
  }

  async function run(dir: string): Promise<{ code: number; out: string }> {
    vi.stubEnv("MONGODB_URI", mongo.uri);
    const write = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    try {
      const code = await runTrendsParity([dir, "--db", mongo.db.databaseName]);
      return { code, out: write.mock.calls.map((c) => String(c[0])).join("") };
    } finally {
      write.mockRestore();
      vi.unstubAllEnvs();
    }
  }

  it("passes and writes the report to the archive when the export matches", async () => {
    const dir = await archiveWith([["Month", "Net Worth", "Expenses", "Savings"], ["Jan '26", 1_000, 0, 0], ["Feb '26", 1_200, 30, 100]]);
    const { code, out } = await run(dir);
    expect(code).toBe(0);
    expect(out).toContain("✓ no unexplained divergences");
    const report = JSON.parse(readFileSync(join(dir, "import", "reports", "trends-parity.json"), "utf8"));
    expect(report.unexplained).toEqual([]);
    expect(report.checked["net-worth"]).toBe(2);
  });

  it("fails on an unexplained divergence and passes once the archive explains it", async () => {
    const dir = await archiveWith([["Month", "Net Worth", "Expenses"], ["Jan '26", 1_000, 0], ["Feb '26", 1_200, 45]]);
    expect((await run(dir)).code).toBe(1);

    writeFileSync(
      join(dir, "import", "trends-explained.json"),
      JSON.stringify([{ period: "2026-02", metrics: ["expenses-month", "expenses-year"], reason: "reclassified row" }]),
    );
    const { code, out } = await run(dir);
    expect(code).toBe(0);
    expect(out).toContain("expenses-month: 2 checked, 1 match, 1 explained, 0 unexplained");
  });

  it("never writes to the database", async () => {
    const dir = await archiveWith([["Month", "Net Worth"], ["Jan '26", 1], ["Feb '26", 2]]);
    const counts = async () =>
      Promise.all(["accounts", "snapshots", "categories", "transactions"].map((c) => coll(c).countDocuments()));
    const before = await counts();
    await run(dir);
    expect(await counts()).toEqual(before);
  });

  it("prints usage without an archive dir", async () => {
    const err = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    try {
      expect(await runTrendsParity([])).toBe(2);
    } finally {
      err.mockRestore();
    }
  });
});

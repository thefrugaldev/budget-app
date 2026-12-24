import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs as nodeParseArgs } from "node:util";

import { type Db } from "mongodb";

import { shiftMonth } from "@/lib/budget/range";
import { COLLECTIONS } from "@/lib/db/collections";
import type {
  AccountDocument,
  CategoryDocument,
  SnapshotDocument,
  TransactionDocument,
} from "@/lib/db/documents";
import { toAccount, toCategory, toSnapshot, toTransaction } from "@/lib/db/mappers";
import { monthlyNetWorthSeries } from "@/lib/net-worth/series";
import {
  expensesByYear,
  growthSources,
  monthlyFlows,
  monthlyNetWorthChange,
  sameMonthComparison,
} from "@/lib/trends";
import type { MonthlyTrendPoint } from "@/types/budget";
import type { NetWorthPoint } from "@/types/net-worth";

import { resolveHouseholdId } from "./apply";
import { connectMongo, runCli } from "./cli";
import type { ReconciliationReport } from "./manifest-types";
import { readSheetExport, SHEET_EXPORT_FILE, type SheetExport } from "./sheet-export";
import type { OverridesConfig } from "./types";

/**
 * Trends parity (#216 chunk 5, stories 25–26): prove the Trends calculations
 * agree with the Google Sheet. It runs the app's own `lib/trends` functions
 * over the database (read through the app's mappers, as the page will) and
 * diffs them against the Sheet's monthly export in the private archive.
 *
 * **Read-only.** Nothing is written to the database. The full report, which
 * holds real figures, goes to the archive's `import/reports/`; the terminal
 * shows only counts and periods.
 *
 * What's compared depends on the export's columns:
 *   - `Net Worth` (always): monthly net worth, monthly change, same month each
 *     year (growth since), and the yearly net-worth change behind growth sources.
 *   - `Expenses` / `Savings` (when present): monthly and yearly totals.
 *
 * A difference is **explained** when a reason matches it, otherwise
 * **unexplained** and the command fails. Reasons come from the archive:
 *   - every override in `import/overrides.json` explains the budget metrics for
 *     its cell's month (and that month's year);
 *   - `import/trends-explained.json` (optional) lists any other known
 *     divergence, such as an expense row reclassified as savings (ADR 0005):
 *     `[{ "period": "2021-03", "metrics": ["expenses-month"], "reason": "…" }]`.
 *
 * Savings rate is not compared: the app deliberately uses its own definition
 * (saved ÷ gross income), so it is expected to differ from the Sheet's.
 */

export const TRENDS_METRICS = [
  "net-worth",
  "net-worth-change",
  "same-month-growth",
  "growth-change",
  "expenses-month",
  "expenses-year",
  "savings-month",
  "savings-year",
] as const;
export type TrendsMetric = (typeof TRENDS_METRICS)[number];

/** Metrics computed from budget transactions, which archive overrides can explain. */
const BUDGET_METRICS: TrendsMetric[] = ["expenses-month", "expenses-year", "savings-month", "savings-year"];

export type TrendsDivergence = {
  metric: TrendsMetric;
  /** `"YYYY-MM"`, `"YYYY"`, or `"YYYY-MM vs YYYY-MM"` for same-month growth. */
  period: string;
  expected: number;
  actual: number;
  deltaCents: number;
  /** Matching reasons; empty for an unexplained divergence. */
  reasons: string[];
};

export type TrendsExplanation = {
  /** `"YYYY-MM"`: explains that month, and the year containing it. `"YYYY"`: that year only. */
  period: string;
  /** Metrics it applies to; all metrics when omitted. */
  metrics?: TrendsMetric[];
  reason: string;
};

export type TrendsParityReport = {
  file: string;
  /** First and last months of the export. */
  range: [string, string] | null;
  checked: Partial<Record<TrendsMetric, number>>;
  notCompared: string[];
  explained: TrendsDivergence[];
  unexplained: TrendsDivergence[];
};

const cents = (n: number) => Math.round(n * 100);

/**
 * Diff the Trends calculations against the Sheet export (pure). `series` is
 * `monthlyNetWorthSeries` over the database; `flows` is `monthlyFlows` through
 * the export's last month.
 */
export function compareTrends(input: {
  series: NetWorthPoint[];
  flows: MonthlyTrendPoint[];
  sheet: SheetExport;
  explanations: TrendsExplanation[];
}): TrendsParityReport {
  const { sheet, explanations } = input;
  const range: [string, string] | null =
    sheet.months.length > 0 ? [sheet.months[0].ym, sheet.months[sheet.months.length - 1].ym] : null;
  const report: TrendsParityReport = {
    file: sheet.file,
    range,
    checked: {},
    notCompared: ["savings rate (app definition: saved ÷ gross income)"],
    explained: [],
    unexplained: [],
  };
  if (!range) return report;

  // Compare only through the export's last month, so "latest month" means the same on both sides.
  const series = input.series.filter((p) => p.ym <= range[1]);
  const flows = input.flows.filter((p) => p.ym <= range[1]);
  const sheetByYm = new Map(sheet.months.map((m) => [m.ym, m]));
  const appNet = new Map(series.map((p) => [p.ym, p.net]));

  const check = (metric: TrendsMetric, period: string, expected: number, actual: number) => {
    report.checked[metric] = (report.checked[metric] ?? 0) + 1;
    if (cents(expected) === cents(actual)) return;
    const reasons = explanations.filter((e) => explains(e, metric, period)).map((e) => e.reason);
    const d = { metric, period, expected, actual, deltaCents: cents(actual) - cents(expected), reasons };
    (reasons.length > 0 ? report.explained : report.unexplained).push(d);
  };

  // C1: net worth per month. A month the app doesn't cover counts as 0.
  for (const m of sheet.months) check("net-worth", m.ym, m.net, appNet.get(m.ym) ?? 0);

  // C2: monthly change, wherever the export has the prior month too.
  for (const c of monthlyNetWorthChange(series)) {
    const now = sheetByYm.get(c.ym);
    const prior = sheetByYm.get(shiftMonth(c.ym, -1));
    if (now && prior) check("net-worth-change", c.ym, now.net - prior.net, c.change);
  }

  // C3: growth since the same month in each prior year, for every month of the year.
  for (let month = 1; month <= 12; month++) {
    const cmp = sameMonthComparison(series, month, "all");
    const anchor = cmp && sheetByYm.get(cmp.anchorYm);
    if (!cmp || !anchor) continue;
    for (const row of cmp.rows.slice(1)) {
      const then = sheetByYm.get(row.ym);
      if (then) check("same-month-growth", `${cmp.anchorYm} vs ${row.ym}`, anchor.net - then.net, row.growthSince);
    }
  }

  // C4/C5: the net-worth change each growth-sources year splits.
  for (const g of growthSources(series, flows, "yearly")) {
    const end = sheetByYm.get(g.toYm);
    const start = sheetByYm.get(shiftMonth(g.fromYm, -1));
    if (end && start) check("growth-change", g.key, end.net - start.net, g.change);
  }

  // C6–C9: expenses and savings, when the export carries them.
  const flowByYm = new Map(flows.map((f) => [f.ym, f]));
  const years = [...new Set(sheet.months.map((m) => m.ym.slice(0, 4)))];
  const appExpensesByYear = new Map(expensesByYear(flows, 12).map((y) => [String(y.year), y.fullYear]));
  for (const [key, has] of [["expenses", sheet.columns.expenses], ["savings", sheet.columns.savings]] as const) {
    if (!has) {
      report.notCompared.push(`${key} (no "${key === "expenses" ? "Expenses" : "Savings"}" column in the export)`);
      continue;
    }
    const field = key === "expenses" ? "spent" : "saved";
    for (const m of sheet.months) check(`${key}-month`, m.ym, m[key] ?? 0, flowByYm.get(m.ym)?.[field] ?? 0);
    for (const year of years) {
      const expected = sheet.months.filter((m) => m.ym.startsWith(year)).reduce((s, m) => s + (m[key] ?? 0), 0);
      const actual =
        key === "expenses"
          ? (appExpensesByYear.get(year) ?? 0)
          : flows.filter((f) => f.ym.startsWith(year)).reduce((s, f) => s + f.saved, 0);
      check(`${key}-year`, year, expected, actual);
    }
  }

  return report;
}

function explains(e: TrendsExplanation, metric: TrendsMetric, period: string): boolean {
  if (e.metrics && !e.metrics.includes(metric)) return false;
  return e.period === period || (/^\d{4}$/.test(period) && e.period.startsWith(`${period}-`));
}

/**
 * Reasons drawn from the archive (pure): one per override, placed in its
 * cell's budget month (looked up in the reconciliation report, which records
 * each cell's month), plus the explicit `trends-explained.json` entries.
 */
export function archiveExplanations(input: {
  overrides: OverridesConfig;
  reconciliation: Pick<ReconciliationReport, "cells">;
  extra?: TrendsExplanation[];
}): TrendsExplanation[] {
  const monthOfRef = new Map(input.reconciliation.cells.map((c) => [c.ref, c.month]));
  const out: TrendsExplanation[] = [];
  for (const [ref, lines] of Object.entries(input.overrides.cells)) {
    const month = monthOfRef.get(ref);
    const year = ref.split("!")[1];
    if (month === undefined || !/^\d{4}$/.test(year)) continue;
    const period = `${year}-${String(month).padStart(2, "0")}`;
    for (const line of lines) {
      out.push({ period, metrics: BUDGET_METRICS, reason: `override ${line.action} at ${ref}: ${line.reason}` });
    }
  }
  return [...out, ...(input.extra ?? [])];
}

/** The Trends inputs for one household, read through the app's mappers (read-only). */
export async function loadTrendsInputs(
  db: Db,
  householdId: string,
  endYm: string,
): Promise<{ series: NetWorthPoint[]; flows: MonthlyTrendPoint[] }> {
  const scope = { householdId };
  const [accounts, snapshots, transactions, categories] = await Promise.all([
    db.collection<AccountDocument>(COLLECTIONS.accounts).find(scope).toArray(),
    db.collection<SnapshotDocument>(COLLECTIONS.snapshots).find(scope).toArray(),
    db.collection<TransactionDocument>(COLLECTIONS.transactions).find(scope).toArray(),
    db.collection<CategoryDocument>(COLLECTIONS.categories).find(scope).toArray(),
  ]);
  return {
    series: monthlyNetWorthSeries(accounts.map(toAccount), snapshots.map(toSnapshot)),
    flows: monthlyFlows(transactions.map(toTransaction), categories.map(toCategory), endYm),
  };
}

// ── CLI ──────────────────────────────────────────────────────────────────────

export const TRENDS_PARITY_REPORT = "trends-parity.json";
export const TRENDS_EXPLAINED_FILE = "trends-explained.json";

export async function runTrendsParity(argv: string[]): Promise<number> {
  const args = parseArgs(argv);
  if (!args.archiveDir) {
    process.stderr.write("usage: MONGODB_URI=… pnpm trends:parity <archive-dir> [--db <name>]\n");
    return 2;
  }
  const importDir = join(args.archiveDir, "import");
  const sheet = await readSheetExport(join(args.archiveDir, SHEET_EXPORT_FILE));
  const explanations = archiveExplanations({
    overrides: readJsonIfExists<OverridesConfig>(join(importDir, "overrides.json")) ?? { cells: {}, refundKeywords: [] },
    reconciliation: readJsonIfExists<ReconciliationReport>(join(importDir, "reports", "reconciliation.json")) ?? { cells: [] },
    extra: readJsonIfExists<TrendsExplanation[]>(join(importDir, TRENDS_EXPLAINED_FILE)),
  });
  const endYm = sheet.months.at(-1)?.ym ?? "0000-00";

  const { client, db } = await connectMongo(args.db);
  let report: TrendsParityReport;
  try {
    const householdId = await resolveHouseholdId(db);
    report = compareTrends({ ...(await loadTrendsInputs(db, householdId, endYm)), sheet, explanations });
  } finally {
    await client.close();
  }

  const reportPath = join(importDir, "reports", TRENDS_PARITY_REPORT);
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
  process.stdout.write(formatSummary(report, db.databaseName, reportPath));
  return report.unexplained.length === 0 ? 0 : 1;
}

/** Counts and periods only: real figures stay in the archive report. */
export function formatSummary(report: TrendsParityReport, dbName: string, reportPath: string): string {
  const lines = [
    `trends parity → db "${dbName}" vs ${report.file}` +
      (report.range ? ` (${report.range[0]} – ${report.range[1]})` : " (no months)"),
  ];
  for (const metric of TRENDS_METRICS) {
    const n = report.checked[metric];
    if (n === undefined) continue;
    const explained = report.explained.filter((d) => d.metric === metric).length;
    const unexplained = report.unexplained.filter((d) => d.metric === metric).length;
    lines.push(`  ${metric}: ${n} checked, ${n - explained - unexplained} match, ${explained} explained, ${unexplained} unexplained`);
  }
  for (const nc of report.notCompared) lines.push(`  not compared: ${nc}`);
  if (report.unexplained.length === 0) {
    lines.push("  ✓ no unexplained divergences");
  } else {
    lines.push(`  ✗ ${report.unexplained.length} unexplained divergence(s):`);
    for (const d of report.unexplained) lines.push(`    [${d.metric}] ${d.period}`);
  }
  lines.push(`  report: ${reportPath}`);
  return lines.join("\n") + "\n";
}

function readJsonIfExists<T>(path: string): T | undefined {
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : undefined;
}

function parseArgs(argv: string[]): { archiveDir?: string; db?: string } {
  const { values, positionals } = nodeParseArgs({
    args: argv,
    options: { db: { type: "string" } },
    allowPositionals: true,
    strict: true,
  });
  return { archiveDir: positionals[0], db: values.db };
}

runCli(import.meta.url, "trends parity", () => runTrendsParity(process.argv.slice(2)));

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { parseArgs as nodeParseArgs } from "node:util";

import { buildExtract } from "./build-manifest";
import { runCli } from "./cli";
import { parseIncome, parseMapping, parseOverrides } from "./config";
import { assertIconsResolve } from "./icon-validate";
import {
  buildNetWorthTotals,
  NET_WORTH_EXPORT_FILE,
  NET_WORTH_MANIFEST,
  readNetWorthExport,
} from "./net-worth-export";
import { readWorkbook } from "./workbook";
import type { ExtractResult, NetWorthTotalsManifest } from "./manifest-types";

/**
 * The `extract` CLI (chunk 2): parse the workbook archive + curated configs
 * into reviewable manifests and reconciliation/vendor reports. No database
 * contact and deterministic output — unchanged inputs produce byte-identical
 * files (ADR 0005 decision 4). `apply` (chunk 3) consumes the manifests later.
 *
 *   pnpm import:extract <archive-dir> [--out <dir>]
 *
 * Layout under the archive dir: `YYYY.xlsx` workbooks at the root; configs and
 * output under `import/` (`mapping.json`, `overrides.json`, `income.json`,
 * `manifest/`, `reports/`) — matching the private archive repo's README.
 *
 * The reconciliation gate is hard: any unreconciled cell prints a summary and
 * exits non-zero, so a divergent extract never silently produces a manifest.
 *
 * The net-worth export (`MF Net Worth Export.xlsx`, #216 chunk 3) is optional:
 * when present at the archive root it becomes `manifest/net-worth.json`. It is
 * parsed **before** any manifest is written, so a malformed export fails the
 * run without leaving a partial manifest set behind.
 */
export async function runExtract(argv: string[]): Promise<number> {
  const args = parseArgs(argv);
  const archiveDir = args.archiveDir;
  if (!archiveDir) {
    process.stderr.write(
      "usage: pnpm import:extract <archive-dir> [--out <dir>]\n",
    );
    return 2;
  }

  const importDir = join(archiveDir, "import");
  const outDir = args.out ?? importDir;

  warnOnLockFiles(archiveDir);

  const mapping = parseMapping(readJson(join(importDir, "mapping.json"), true));
  const overrides = parseOverrides(readJson(join(importDir, "overrides.json"), false));
  const income = parseIncome(readJson(join(importDir, "income.json"), false));
  assertIconsResolve(mapping, income);

  const workbookFiles = readdirSync(archiveDir)
    .filter((f) => /^\d{4}\.xlsx$/.test(f))
    .sort();
  if (workbookFiles.length === 0) {
    throw new Error(`No YYYY.xlsx workbooks found in ${archiveDir}`);
  }
  const workbooks = await Promise.all(
    workbookFiles.map((f) => readWorkbook(join(archiveDir, f))),
  );

  const result = buildExtract({ workbooks, mapping, overrides, income });

  const exportPath = join(archiveDir, NET_WORTH_EXPORT_FILE);
  const netWorth = existsSync(exportPath)
    ? buildNetWorthTotals(await readNetWorthExport(exportPath))
    : undefined;

  // Reports are the diagnostic and are always written. Manifests are written
  // ONLY when the reconciliation gate passes — a failed run must never leave a
  // partial manifest on disk (unreconciled cells emit no transactions), which a
  // later step could mistake for the current, complete extract.
  writeReports(outDir, result);

  const { reconciliation: recon } = result;
  const crossFailed =
    recon.liabilityCrossChecksTotal - recon.liabilityCrossChecksPassed;
  process.stdout.write(
    `extract: ${recon.totalCells} cells — ${recon.exact} exact, ` +
      `${recon.reconciledByFlip} by flip, ${recon.unreconciled} unreconciled; ` +
      `payoff cross-check: ${recon.liabilityCrossChecksPassed}/${recon.liabilityCrossChecksTotal} passed\n`,
  );
  if (recon.unreconciled > 0 || crossFailed > 0) {
    if (recon.unreconciled > 0) {
      process.stderr.write(
        `FAILED reconciliation gate: ${recon.unreconciled} cell(s) do not balance. `,
      );
    }
    if (crossFailed > 0) {
      process.stderr.write(
        `FAILED payoff cross-check: ${crossFailed} liability payoff(s) diverge from the ` +
          `recorded balance beyond 0.5% (or have no matching balance). `,
      );
    }
    process.stderr.write(
      `No manifest written. See ${join(outDir, "reports", "reconciliation.json")} ` +
        `(failures listed first).\n`,
    );
    return 1;
  }

  writeManifests(outDir, result, netWorth);
  if (netWorth) {
    const { totals } = netWorth;
    process.stdout.write(
      totals.length > 0
        ? `net-worth export: ${totals.length} months (${totals[0].ym} – ${totals[totals.length - 1].ym})\n`
        : "net-worth export: no months\n",
    );
  } else {
    process.stdout.write(`net-worth export: ${NET_WORTH_EXPORT_FILE} not found — skipped\n`);
  }
  return 0;
}

function writeManifests(
  outDir: string,
  result: ExtractResult,
  netWorth: NetWorthTotalsManifest | undefined,
): void {
  const manifestDir = join(outDir, "manifest");
  mkdirSync(manifestDir, { recursive: true });
  writeJson(join(manifestDir, "categories.json"), result.categories);
  for (const wb of result.workbooks) {
    const year = wb.file.replace(/\.xlsx$/, "");
    writeJson(join(manifestDir, `${year}.json`), wb);
  }
  if (netWorth) writeJson(join(manifestDir, NET_WORTH_MANIFEST), netWorth);
}

function writeReports(outDir: string, result: ExtractResult): void {
  const reportsDir = join(outDir, "reports");
  mkdirSync(reportsDir, { recursive: true });
  writeJson(join(reportsDir, "reconciliation.json"), result.reconciliation);
  writeJson(join(reportsDir, "vendors.json"), result.vendors);
}

function warnOnLockFiles(dir: string): void {
  const locks = readdirSync(dir).filter((f) => f.startsWith("~$") && f.endsWith(".xlsx"));
  if (locks.length > 0) {
    process.stderr.write(
      `WARNING: Excel lock file(s) present (${locks.join(", ")}). A workbook is ` +
        `open in Excel — you may be extracting a mid-edit save. Close it first.\n`,
    );
  }
}

function readJson(path: string, required: boolean): unknown {
  if (!existsSync(path)) {
    if (required) throw new Error(`Required config not found: ${path}`);
    return undefined;
  }
  return JSON.parse(readFileSync(path, "utf8"));
}

/** Write atomically (tmp + rename) so a crash mid-write can't truncate a file. */
function writeJson(path: string, value: unknown): void {
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, stableStringify(value) + "\n", "utf8");
  renameSync(tmp, path);
}

/**
 * Deterministic JSON: object keys sorted recursively so serialization never
 * depends on insertion order. Document arrays are already sorted by `importRef`
 * in the builder, so the whole output is byte-stable across runs.
 */
function stableStringify(value: unknown): string {
  return JSON.stringify(sortKeys(value), null, 2);
}
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value as Record<string, unknown>)
        .sort()
        .map((k) => [k, sortKeys((value as Record<string, unknown>)[k])]),
    );
  }
  return value;
}

/**
 * Parse args via `node:util` in strict mode: an unknown flag or a `--out` with
 * no value throws (rather than being silently ignored and clobbering the
 * default output dir). The first positional is the archive directory.
 */
function parseArgs(argv: string[]): { archiveDir?: string; out?: string } {
  const { values, positionals } = nodeParseArgs({
    args: argv,
    options: { out: { type: "string" } },
    allowPositionals: true,
    strict: true,
  });
  return { archiveDir: positionals[0], out: values.out };
}

runCli(import.meta.url, "extract", () => runExtract(process.argv.slice(2)));

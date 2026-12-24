import { basename } from "node:path";

import ExcelJS from "exceljs";

import { hashImportRef } from "./import-ref";
import type { ManifestNetWorthTotal, NetWorthTotalsManifest } from "./manifest-types";

/**
 * The household's monthly net-worth export (#216 chunk 3, ADR 0003 addendum):
 * one row per month with a whole-household net-worth figure, used to fill
 * net-worth history before the first check-in. It lives at the archive root
 * beside the year workbooks.
 *
 * Layout: the first worksheet, row 1 = headers, located **by header text**
 * (`Month`, `Net Worth`, case/space-insensitive) so extra columns or a
 * reordered export still read correctly. Rows run newest-first, but nothing
 * depends on row order. `Month` may be a real date (a Sheets/Excel date cell)
 * or text such as `Jun '26`, `June 2026`, `6/1/2026`, or `2026-06`.
 *
 * Like `workbook.ts`, all ExcelJS contact is confined to the readers here; the
 * manifest builder is pure.
 */
export const NET_WORTH_EXPORT_FILE = "MF Net Worth Export.xlsx";

/** Its manifest filename under `import/manifest/` (written by extract, read by apply). */
export const NET_WORTH_MANIFEST = "net-worth.json";

/** One data row of the export, before month parsing. */
export type RawNetWorthRow = {
  /** 1-based worksheet row number (for the importRef / error messages). */
  row: number;
  /** A1 address of the Net Worth cell, e.g. `B7`. */
  cell: string;
  month: Date | string;
  /** Net worth in integer cents (signed). */
  cents: number;
};

export type RawNetWorthExport = {
  file: string;
  sheet: string;
  rows: RawNetWorthRow[];
};

export async function readNetWorthExport(filePath: string): Promise<RawNetWorthExport> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  return parseExport(wb, basename(filePath));
}

/** Read the export from an in-memory buffer (used by the fixture-based tests). */
export async function readNetWorthExportBuffer(
  buffer: ArrayBuffer | Buffer,
  file: string,
): Promise<RawNetWorthExport> {
  const wb = new ExcelJS.Workbook();
  // Same exceljs/@types/node Buffer bridge as `readWorkbookBuffer`.
  await wb.xlsx.load(buffer as unknown as Parameters<typeof wb.xlsx.load>[0]);
  return parseExport(wb, file);
}

const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, "");

function parseExport(wb: ExcelJS.Workbook, file: string): RawNetWorthExport {
  const ws = wb.worksheets[0];
  if (!ws) throw new Error(`${file}: no worksheet`);

  let monthCol: number | undefined;
  let netCol: number | undefined;
  ws.getRow(1).eachCell((cell, col) => {
    const header = normalize(String(cell.value ?? ""));
    if (header === "month") monthCol = col;
    if (header === "networth") netCol = col;
  });
  if (monthCol === undefined || netCol === undefined) {
    throw new Error(`${file}: expected "Month" and "Net Worth" header columns in row 1`);
  }

  const rows: RawNetWorthRow[] = [];
  for (let r = 2; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const monthValue = cellValue(row.getCell(monthCol));
    const netCell = row.getCell(netCol);
    const netValue = cellValue(netCell);
    const blank = (v: unknown) => v === null || v === undefined || v === "";
    if (blank(monthValue) && blank(netValue)) continue; // trailing empty row
    if (blank(monthValue)) throw new Error(`${file}!${netCell.address}: net worth with no month`);
    if (typeof netValue !== "number" || !Number.isFinite(netValue)) {
      throw new Error(`${file}!${netCell.address}: net worth is not a number`);
    }
    rows.push({
      row: r,
      cell: netCell.address,
      month: monthValue instanceof Date ? monthValue : String(monthValue).trim(),
      cents: Math.round(netValue * 100),
    });
  }
  return { file, sheet: ws.name, rows };
}

/** A cell's plain value, unwrapping formula results. */
function cellValue(cell: ExcelJS.Cell): unknown {
  const v = cell.value;
  if (v && typeof v === "object" && !(v instanceof Date) && "result" in v) return v.result;
  return v;
}

const MONTH_NAMES = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

/** 1–12 for a full or 3-letter month name ("jun", "june", "sept"), else 0. */
function monthNumber(name: string): number {
  const i = MONTH_NAMES.findIndex(
    (full) => full === name || full.slice(0, 3) === name || (name === "sept" && full === "september"),
  );
  return i + 1;
}

/**
 * An export month cell → `"YYYY-MM"`, or `null` when unrecognised. Dates are
 * read in UTC (ExcelJS materialises date cells as UTC midnight).
 */
export function parseExportMonth(value: Date | string): string | null {
  const ym = (y: number, m: number) =>
    y >= 1900 && m >= 1 && m <= 12 ? `${y}-${String(m).padStart(2, "0")}` : null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : ym(value.getUTCFullYear(), value.getUTCMonth() + 1);
  }
  const s = value.trim().toLowerCase();

  // "jun '26", "june '26", "jun 2026", "june 2026"
  let m = /^([a-z]+)\.?\s+'?(\d{2}|\d{4})$/.exec(s);
  if (m) {
    const month = monthNumber(m[1]);
    if (month === 0) return null;
    const year = m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2]);
    return ym(year, month);
  }
  // "6/1/2026" (US M/D/YYYY)
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return ym(Number(m[3]), Number(m[1]));
  // "2026-06" or "2026-06-01"
  m = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(s);
  if (m) return ym(Number(m[1]), Number(m[2]));
  return null;
}

/**
 * The export → the net-worth totals manifest (pure). Each document's `_id` is
 * keyed by **file + month**, not by row: the export grows newest-first, so a
 * new month shifts every row down, and a row-keyed id would re-insert every
 * month (tripping the `(householdId, ym)` unique index before the orphan sweep).
 * `importRef` still points at the exact source cell for traceability, and is
 * prefixed `<file>!` so apply's per-file orphan sweep scopes to this export.
 * Totals come out in month order. Throws on an unparseable or duplicated month.
 */
export function buildNetWorthTotals(raw: RawNetWorthExport): NetWorthTotalsManifest {
  const seen = new Map<string, string>();
  const totals: ManifestNetWorthTotal[] = [];
  for (const r of raw.rows) {
    const ym = parseExportMonth(r.month);
    const ref = `${raw.file}!${raw.sheet}!${r.cell}#1`;
    if (ym === null) throw new Error(`${ref}: unrecognised month ${JSON.stringify(String(r.month))}`);
    const dup = seen.get(ym);
    if (dup) throw new Error(`${ref}: month ${ym} already appears at ${dup}`);
    seen.set(ym, ref);
    totals.push({
      _id: hashImportRef(`${raw.file}!month!${ym}`),
      importRef: ref,
      ym,
      net: r.cents / 100,
    });
  }
  totals.sort((a, b) => (a.ym < b.ym ? -1 : a.ym > b.ym ? 1 : 0));
  return { file: raw.file, totals };
}

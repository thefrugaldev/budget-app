import { basename } from "node:path";

import ExcelJS from "exceljs";

/**
 * The household's monthly Sheet export (#216 chunk 5): the figures the Google
 * Sheet's Trends charts are built from. It's read **for comparison only** by
 * the trends parity command and never imported (the app already holds this
 * history). It lives at the archive root as `MF Net Worth Export.xlsx`.
 *
 * Layout: the first worksheet, row 1 = headers, located **by header text**
 * (case- and space-insensitive) so extra or reordered columns still read:
 *   - `Month` (required): a date cell, or text such as `Jun '26`, `June 2026`,
 *     `6/1/2026` or `2026-06`.
 *   - `Net Worth` (required).
 *   - `Expenses` and `Savings` (optional). A copy of the Sheet that includes
 *     them lets parity check the spending and saving charts too.
 *
 * Expense and savings columns are read as positive outflows. A column whose
 * nonzero values are all negative (an export that signs outflows negative) is
 * flipped. All ExcelJS contact is confined to this file.
 */
export const SHEET_EXPORT_FILE = "MF Net Worth Export.xlsx";

export type SheetExportMonth = {
  ym: string;
  net: number;
  expenses?: number;
  savings?: number;
};

export type SheetExport = {
  file: string;
  /** Which optional columns the export carries. */
  columns: { expenses: boolean; savings: boolean };
  /** One entry per month, oldest first. */
  months: SheetExportMonth[];
};

export async function readSheetExport(filePath: string): Promise<SheetExport> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  return parseSheetExport(wb, basename(filePath));
}

/** Read the export from an in-memory buffer (used by the fixture-based tests). */
export async function readSheetExportBuffer(
  buffer: ArrayBuffer | Buffer,
  file: string,
): Promise<SheetExport> {
  const wb = new ExcelJS.Workbook();
  // Same exceljs/@types/node Buffer bridge as `readWorkbookBuffer`.
  await wb.xlsx.load(buffer as unknown as Parameters<typeof wb.xlsx.load>[0]);
  return parseSheetExport(wb, file);
}

const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, "");
const HEADERS = {
  month: ["month"],
  net: ["networth"],
  expenses: ["expenses", "expense", "spending"],
  savings: ["savings", "saved"],
} as const;

function parseSheetExport(wb: ExcelJS.Workbook, file: string): SheetExport {
  const ws = wb.worksheets[0];
  if (!ws) throw new Error(`${file}: no worksheet`);

  const col: Partial<Record<keyof typeof HEADERS, number>> = {};
  ws.getRow(1).eachCell((cell, c) => {
    const header = normalize(String(cell.value ?? ""));
    for (const [key, names] of Object.entries(HEADERS) as [keyof typeof HEADERS, readonly string[]][]) {
      if (names.includes(header)) col[key] = c;
    }
  });
  if (col.month === undefined || col.net === undefined) {
    throw new Error(`${file}: expected "Month" and "Net Worth" header columns in row 1`);
  }

  const seen = new Set<string>();
  const months: SheetExportMonth[] = [];
  const blank = (v: unknown) => v === null || v === undefined || v === "";
  for (let r = 2; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const monthValue = cellValue(row.getCell(col.month));
    const netValue = cellValue(row.getCell(col.net));
    if (blank(monthValue) && blank(netValue)) continue; // trailing empty row
    const at = `${file}!${row.getCell(col.net).address}`;
    const ym = parseExportMonth(monthValue instanceof Date ? monthValue : String(monthValue ?? ""));
    if (ym === null) throw new Error(`${at}: unrecognised month ${JSON.stringify(String(monthValue))}`);
    if (seen.has(ym)) throw new Error(`${at}: month ${ym} appears twice`);
    seen.add(ym);
    const entry: SheetExportMonth = { ym, net: number(netValue, `${at}: net worth`) };
    if (col.expenses !== undefined) entry.expenses = number(cellValue(row.getCell(col.expenses)) ?? 0, `${at}: expenses`);
    if (col.savings !== undefined) entry.savings = number(cellValue(row.getCell(col.savings)) ?? 0, `${at}: savings`);
    months.push(entry);
  }
  months.sort((a, b) => a.ym.localeCompare(b.ym));
  flipIfAllNegative(months, "expenses");
  flipIfAllNegative(months, "savings");
  return {
    file,
    columns: { expenses: col.expenses !== undefined, savings: col.savings !== undefined },
    months,
  };
}

function number(v: unknown, what: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${what} is not a number`);
  return v;
}

function flipIfAllNegative(months: SheetExportMonth[], key: "expenses" | "savings"): void {
  const nonzero = months.map((m) => m[key]).filter((v): v is number => v !== undefined && v !== 0);
  if (nonzero.length > 0 && nonzero.every((v) => v < 0)) {
    for (const m of months) if (m[key] !== undefined) m[key] = -m[key]! || 0;
  }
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

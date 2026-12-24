import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import {
  buildNetWorthTotals,
  parseExportMonth,
  readNetWorthExportBuffer,
  type RawNetWorthExport,
} from "./net-worth-export";

const FILE = "MF Net Worth Export.xlsx";

async function exportBuffer(rows: unknown[][]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Sheet1");
  for (const r of rows) ws.addRow(r);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

describe("parseExportMonth", () => {
  it.each([
    ["Jun '26", "2026-06"],
    ["May '19", "2019-05"],
    ["june 2026", "2026-06"],
    ["Sept 2025", "2025-09"],
    ["Dec. 2024", "2024-12"],
    ["6/1/2026", "2026-06"],
    ["2026-06", "2026-06"],
    ["2026-06-01", "2026-06"],
  ])("%s → %s", (input, expected) => {
    expect(parseExportMonth(input)).toBe(expected);
  });

  it("reads a date cell in UTC", () => {
    expect(parseExportMonth(new Date(Date.UTC(2026, 10, 1)))).toBe("2026-11");
  });

  it.each(["Junk '26", "13/1/2026", "2026-13", "", "Total"])("rejects %j", (input) => {
    expect(parseExportMonth(input)).toBeNull();
  });
});

describe("readNetWorthExportBuffer", () => {
  it("locates columns by header, ignoring extras and trailing blank rows", async () => {
    const buf = await exportBuffer([
      ["Expenses", "Month", "Savings", "Net Worth"],
      [1, "Jun '26", 2, 1_000.555],
      [1, new Date(Date.UTC(2026, 4, 1)), 2, -50],
      [null, null, null, null],
    ]);
    const raw = await readNetWorthExportBuffer(buf, FILE);
    expect(raw.sheet).toBe("Sheet1");
    expect(raw.rows).toEqual([
      { row: 2, cell: "D2", month: "Jun '26", cents: 100_056 },
      { row: 3, cell: "D3", month: new Date(Date.UTC(2026, 4, 1)), cents: -5_000 },
    ]);
  });

  it("rejects a missing header, a non-numeric value, and a value with no month", async () => {
    await expect(readNetWorthExportBuffer(await exportBuffer([["Month", "Total"]]), FILE)).rejects.toThrow(
      /"Net Worth"/,
    );
    await expect(
      readNetWorthExportBuffer(await exportBuffer([["Month", "Net Worth"], ["Jun '26", "n/a"]]), FILE),
    ).rejects.toThrow(/B2: net worth is not a number/);
    await expect(
      readNetWorthExportBuffer(await exportBuffer([["Month", "Net Worth"], [null, 5]]), FILE),
    ).rejects.toThrow(/B2: net worth with no month/);
  });
});

describe("buildNetWorthTotals", () => {
  const raw = (rows: RawNetWorthExport["rows"]): RawNetWorthExport => ({ file: FILE, sheet: "Sheet1", rows });

  it("emits month-ordered totals with cell importRefs and month-keyed ids", () => {
    const manifest = buildNetWorthTotals(
      raw([
        { row: 2, cell: "B2", month: "Jun '26", cents: 200_000 },
        { row: 3, cell: "B3", month: "May '26", cents: 150_025 },
      ]),
    );
    expect(manifest.file).toBe(FILE);
    expect(manifest.totals.map((t) => [t.ym, t.net, t.importRef])).toEqual([
      ["2026-05", 1_500.25, `${FILE}!Sheet1!B3#1`],
      ["2026-06", 2_000, `${FILE}!Sheet1!B2#1`],
    ]);
  });

  it("keeps a month's id stable when a newer month shifts every row down", () => {
    const before = buildNetWorthTotals(raw([{ row: 2, cell: "B2", month: "Jun '26", cents: 1 }]));
    const after = buildNetWorthTotals(
      raw([
        { row: 2, cell: "B2", month: "Jul '26", cents: 2 },
        { row: 3, cell: "B3", month: "Jun '26", cents: 1 },
      ]),
    );
    const june = after.totals.find((t) => t.ym === "2026-06")!;
    expect(june._id).toBe(before.totals[0]._id);
    expect(june.importRef).toBe(`${FILE}!Sheet1!B3#1`);
  });

  it("rejects a duplicated or unrecognised month", () => {
    expect(() =>
      buildNetWorthTotals(
        raw([
          { row: 2, cell: "B2", month: "Jun '26", cents: 1 },
          { row: 3, cell: "B3", month: "June 2026", cents: 2 },
        ]),
      ),
    ).toThrow(/2026-06 already appears/);
    expect(() => buildNetWorthTotals(raw([{ row: 2, cell: "B2", month: "Q2", cents: 1 }]))).toThrow(
      /unrecognised month/,
    );
  });
});

import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import { parseExportMonth, readSheetExportBuffer } from "./sheet-export";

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

describe("readSheetExportBuffer", () => {
  it("reads Month and Net Worth by header, oldest first, skipping trailing blank rows", async () => {
    const sheet = await readSheetExportBuffer(
      await exportBuffer([
        ["Notes", "Net Worth", "Month"],
        ["x", 1_200.5, "Jun '26"],
        ["y", -50, new Date(Date.UTC(2026, 4, 1))],
        [null, null, null],
      ]),
      FILE,
    );
    expect(sheet).toEqual({
      file: FILE,
      columns: { expenses: false, savings: false },
      months: [
        { ym: "2026-05", net: -50 },
        { ym: "2026-06", net: 1_200.5 },
      ],
    });
  });

  it("reads optional Expenses and Savings columns, treating a blank as zero", async () => {
    const sheet = await readSheetExportBuffer(
      await exportBuffer([
        ["Month", "Net Worth", "Expenses", "Savings"],
        ["May '26", 100, 40, null],
        ["Jun '26", 200, 0, 25],
      ]),
      FILE,
    );
    expect(sheet.columns).toEqual({ expenses: true, savings: true });
    expect(sheet.months).toEqual([
      { ym: "2026-05", net: 100, expenses: 40, savings: 0 },
      { ym: "2026-06", net: 200, expenses: 0, savings: 25 },
    ]);
  });

  it("flips a column whose outflows are all signed negative", async () => {
    const sheet = await readSheetExportBuffer(
      await exportBuffer([
        ["Month", "Net Worth", "Expenses", "Savings"],
        ["May '26", 100, -40, 10],
        ["Jun '26", 200, 0, -5],
        ["Jul '26", 300, -60, 20],
      ]),
      FILE,
    );
    expect(sheet.months.map((m) => [m.expenses, m.savings])).toEqual([
      [40, 10],
      [0, -5], // savings has a positive value too, so it keeps its signs
      [60, 20],
    ]);
  });

  it("rejects a missing header, an unrecognised or duplicate month, and a non-number", async () => {
    await expect(readSheetExportBuffer(await exportBuffer([["Month", "Total"]]), FILE)).rejects.toThrow(
      /"Month" and "Net Worth"/,
    );
    await expect(
      readSheetExportBuffer(await exportBuffer([["Month", "Net Worth"], ["Total", 1]]), FILE),
    ).rejects.toThrow(/unrecognised month "Total"/);
    await expect(
      readSheetExportBuffer(await exportBuffer([["Month", "Net Worth"], ["Jun '26", 1], ["June 2026", 2]]), FILE),
    ).rejects.toThrow(/2026-06 appears twice/);
    await expect(
      readSheetExportBuffer(await exportBuffer([["Month", "Net Worth"], ["Jun '26", "n/a"]]), FILE),
    ).rejects.toThrow(/net worth is not a number/);
  });
});

import { describe, expect, it, vi } from "vitest";
import * as XLSX from "xlsx";
import {
  CHOICE_SHEET,
  withValidations,
  writeWithDropdowns,
} from "../../src/lib/excel/dropdowns";

vi.mock("@/lib/db", () => ({ prisma: {} }));

const zipped = (bytes: Buffer, path: string) => {
  const zip = XLSX.CFB.read(bytes, { type: "buffer" });
  return Buffer.from(XLSX.CFB.find(zip, path).content).toString("utf8");
};

const template = () => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([
      ["Kode", "Cabang", "Tujuan", "Aktif"],
      ["A1", 7, 8, "Y"],
    ]),
    "Data",
  );
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([["Petunjuk"]]),
    "Petunjuk",
  );
  return book;
};

describe("writeWithDropdowns", () => {
  const bytes = writeWithDropdowns(template(), "Data", [
    { column: 1, rows: [2, 1001], title: "Cabang", values: [7, 8, 9] },
    { column: 2, rows: [2, 1001], title: "Cabang", values: [7, 8, 9] },
    {
      column: 3,
      rows: [2, 1001],
      title: "Aktif",
      values: ["Y", "N"],
      style: "warning",
    },
    { column: 0, rows: [2, 1001], title: "Kosong", values: [] },
  ]);

  it("keeps the data sheet first with its cells unchanged", () => {
    const book = XLSX.read(bytes);
    expect(book.SheetNames).toEqual(["Data", "Petunjuk", CHOICE_SHEET]);
    expect(XLSX.utils.sheet_to_json(book.Sheets.Data, { header: 1 })).toEqual([
      ["Kode", "Cabang", "Tujuan", "Aktif"],
      ["A1", 7, 8, "Y"],
    ]);
  });

  it("stores each distinct list once on a hidden sheet", () => {
    const book = XLSX.read(bytes);
    expect(book.Workbook?.Sheets?.[2]?.Hidden).toBe(1);
    expect(
      XLSX.utils.sheet_to_json(book.Sheets[CHOICE_SHEET], { header: 1 }),
    ).toEqual([["Cabang", "Aktif"], [7, "Y"], [8, "N"], [9]]);
  });

  it("adds list validation to the data sheet only", () => {
    const xml = zipped(bytes, "/xl/worksheets/sheet1.xml");
    expect(xml).toContain('<dataValidations count="3">');
    expect(xml).toContain('sqref="B2:B1001"><formula1>Pilihan!$A$2:$A$4');
    expect(xml).toContain('sqref="C2:C1001"><formula1>Pilihan!$A$2:$A$4');
    expect(xml).toMatch(
      /errorStyle="warning"[^>]*sqref="D2:D1001"><formula1>Pilihan!\$B\$2:\$B\$3/,
    );
    // Schema order: before ignoredErrors, after sheetData.
    expect(xml.indexOf("<dataValidations")).toBeGreaterThan(
      xml.indexOf("</sheetData>"),
    );
    expect(zipped(bytes, "/xl/worksheets/sheet2.xml")).not.toContain(
      "dataValidation",
    );
  });

  it("writes a plain workbook when no list has values", () => {
    const plain = writeWithDropdowns(template(), "Data", [
      { column: 1, rows: [2, 10], title: "Cabang", values: [] },
    ]);
    expect(XLSX.read(plain).SheetNames).toEqual(["Data", "Petunjuk"]);
  });
});

describe("withValidations", () => {
  it("places the block before the first element that must follow it", () => {
    expect(
      withValidations(
        "<worksheet><sheetData/><pageMargins/><ignoredErrors/></worksheet>",
        ["<dataValidation/>"],
      ),
    ).toBe(
      '<worksheet><sheetData/><dataValidations count="1"><dataValidation/></dataValidations><pageMargins/><ignoredErrors/></worksheet>',
    );
    expect(
      withValidations("<worksheet><sheetData/></worksheet>", ["<x/>"]),
    ).toBe(
      '<worksheet><sheetData/><dataValidations count="1"><x/></dataValidations></worksheet>',
    );
  });
});

describe("cash template", () => {
  it("offers the account codes and D/K on the Import sheet", async () => {
    const { cashTemplate } = await import(
      "../../src/features/finance/server/cash-import"
    );
    const bytes = cashTemplate([
      { code: "11020001", name: "Bank" },
      { code: "52100099", name: "Biaya" },
    ]);
    const xml = zipped(bytes, "/xl/worksheets/sheet1.xml");
    expect(xml).toContain('sqref="C4:C503"><formula1>Pilihan!$A$2:$A$3');
    expect(xml).toContain('sqref="G4:G503"><formula1>Pilihan!$B$2:$B$3');
    const book = XLSX.read(bytes);
    expect(book.SheetNames[0]).toBe("Import");
    expect(
      XLSX.utils.sheet_to_json(book.Sheets[CHOICE_SHEET], { header: 1 }),
    ).toEqual([
      ["No. Akun", "Posisi"],
      ["11020001", "D"],
      ["52100099", "K"],
    ]);
  });
});

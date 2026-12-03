import { describe, expect, it, vi } from "vitest";
import * as XLSX from "xlsx";
import {
  byCode,
  byName,
  CHOICE_SHEET,
  codeOf,
  nameLabels,
  withValidations,
  writeWithDropdowns,
} from "../../src/lib/excel/dropdowns";

vi.mock("@/lib/db", () => ({ prisma: {} }));

const zipped = (bytes: Buffer, path: string) => {
  const zip = XLSX.CFB.read(bytes, { type: "buffer" });
  return Buffer.from(XLSX.CFB.find(zip, path).content).toString("utf8");
};

const branches = [
  { id: 7, name: "Jakarta" },
  { id: 8, name: "Bandung" },
  { id: 9, name: "Surabaya" },
];

// Provider-style layout: a name column, then the code column the import reads.
const template = () => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([
      ["Kode", "Asal", "Asal Code", "Marketing", "Aktif"],
      ["A1", "Jakarta", 7, 8, "Y"],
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

describe("labels", () => {
  it("adds the code only where two names are the same", () => {
    expect(
      nameLabels([
        { id: 1, name: "Trucking" },
        { id: 5, name: "Trucking" },
        { id: 6, name: "Express" },
        { id: 9, name: "EXPRESS" },
        { id: 2, name: "Reguler" },
      ]),
    ).toEqual([
      "Trucking (1)",
      "Trucking (5)",
      "Express (6)",
      "EXPRESS (9)",
      "Reguler",
    ]);
  });

  it("reads the code out of a 'kode - nama' choice", () => {
    expect(codeOf("12 - Jakarta - Pusat")).toBe("12");
    expect(codeOf("1-1000 - Kas")).toBe("1-1000");
    expect(codeOf("12")).toBe("12");
    expect(codeOf("Jakarta")).toBe("Jakarta");
  });
});

describe("writeWithDropdowns", () => {
  const bytes = writeWithDropdowns(template(), "Data", [
    byName(1, 2, [2, 11], "Cabang", branches),
    byCode(3, [2, 11], "Marketing", [{ id: 8, name: "Budi" }]),
    {
      column: 4,
      rows: [2, 11],
      title: "Aktif",
      values: ["Y", "N"],
      style: "warning",
    },
    { column: 0, rows: [2, 11], title: "Kosong", values: [] },
  ]);
  const book = XLSX.read(bytes, { cellFormula: true });
  const data = book.Sheets.Data;

  it("keeps the data sheet first and the values the import reads", () => {
    expect(book.SheetNames).toEqual(["Data", "Petunjuk", CHOICE_SHEET]);
    expect(
      XLSX.utils.sheet_to_json(XLSX.read(bytes).Sheets.Data, { header: 1 })[1],
    ).toEqual(["A1", "Jakarta", 7, 8, "Y"]);
  });

  it("fills the code column with a lookup of the chosen name", () => {
    expect(data.C2.f).toBe(
      'IF(B2="",7,IFERROR(INDEX(Pilihan!$B$2:$B$4,MATCH(B2,Pilihan!$A$2:$A$4,0)),7))',
    );
    expect(data.C2.v).toBe(7);
    expect(data.C11.f).toBe(
      'IF(B11="","",IFERROR(INDEX(Pilihan!$B$2:$B$4,MATCH(B11,Pilihan!$A$2:$A$4,0)),""))',
    );
    expect(data.C11.v).toBe("");
  });

  it("stores names with their codes on a hidden sheet", () => {
    expect(book.Workbook?.Sheets?.[2]?.Hidden).toBe(1);
    expect(
      XLSX.utils.sheet_to_json(book.Sheets[CHOICE_SHEET], { header: 1 }),
    ).toEqual([
      ["Cabang", "Cabang (kode)", "Marketing", "Aktif"],
      ["Jakarta", 7, "8 - Budi", "Y"],
      ["Bandung", 8, undefined, "N"],
      ["Surabaya", 9],
    ]);
  });

  it("puts the name list on the name column", () => {
    const xml = zipped(bytes, "/xl/worksheets/sheet1.xml");
    expect(xml).toContain('<dataValidations count="3">');
    expect(xml).toMatch(
      /errorStyle="stop"[^>]*sqref="B2:B11"><formula1>Pilihan!\$A\$2:\$A\$4/,
    );
    expect(xml).toMatch(
      /errorStyle="warning"[^>]*sqref="D2:D11"><formula1>Pilihan!\$C\$2:\$C\$2/,
    );
    expect(xml).toMatch(
      /errorStyle="warning"[^>]*sqref="E2:E11"><formula1>Pilihan!\$D\$2:\$D\$3/,
    );
    expect(xml.indexOf("<dataValidations")).toBeGreaterThan(
      xml.indexOf("</sheetData>"),
    );
    expect(zipped(bytes, "/xl/worksheets/sheet2.xml")).not.toContain(
      "dataValidation",
    );
  });

  it("writes a plain workbook when no list has values", () => {
    const plain = writeWithDropdowns(template(), "Data", [
      byName(1, 2, [2, 10], "Cabang", []),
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
  it("picks the account by name and fills No. Akun", async () => {
    const { cashTemplate } = await import(
      "../../src/features/finance/server/cash-import"
    );
    const bytes = cashTemplate([
      { code: "11020001", name: "Bank" },
      { code: "52100099", name: "Biaya" },
    ]);
    const xml = zipped(bytes, "/xl/worksheets/sheet1.xml");
    expect(xml).toContain('sqref="D4:D503"><formula1>Pilihan!$A$2:$A$3');
    expect(xml).toContain('sqref="G4:G503"><formula1>Pilihan!$C$2:$C$3');
    const book = XLSX.read(bytes, { cellFormula: true });
    expect(book.SheetNames[0]).toBe("Import");
    expect(book.Sheets.Import.C6.f).toContain("MATCH(D6,Pilihan!$A$2:$A$3,0)");
    // Sample rows keep their account number.
    expect(book.Sheets.Import.C4.v).toBe("52100099");
  });
});

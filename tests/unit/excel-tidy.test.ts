import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { guessLook, setLook, writeXlsx } from "../../src/lib/excel/tidy";

const part = (bytes: Buffer, path: string) => {
  const zip = XLSX.CFB.read(bytes, { type: "buffer" });
  return Buffer.from(XLSX.CFB.find(zip, path).content).toString("utf8");
};

const report = [
  ["Laporan Contoh"],
  ["Periode : November 2026"],
  [],
  ["No", "Cabang", "Total AWB"],
  [1, "Jakarta", 1200],
  [2, "Bandung Raya Selatan", 35],
  ["", "TOTAL", 1235],
];

describe("guessLook", () => {
  it("finds titles, the header and total rows", () => {
    expect(guessLook(report)).toEqual({
      header: [3],
      title: [0, 1],
      bold: [6],
      freeze: 4,
    });
  });

  it("styles a header repeated per block but freezes nothing", () => {
    const look = guessLook([
      ["Rekap"],
      ["No", "Tujuan"],
      [1, "A"],
      [],
      ["No", "Tujuan"],
      [1, "B"],
    ]);
    expect(look.header).toEqual([1, 4]);
    expect(look.freeze).toBe(0);
  });
});

describe("writeXlsx", () => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(report), "R");
  const bytes = writeXlsx(book);
  const sheet = part(bytes, "/xl/worksheets/sheet1.xml");
  const styles = part(bytes, "/xl/styles.xml");

  it("keeps every value", () => {
    expect(
      XLSX.utils.sheet_to_json(XLSX.read(bytes).Sheets.R, {
        header: 1,
        blankrows: true,
      }),
    ).toEqual(
      XLSX.utils.sheet_to_json(XLSX.utils.aoa_to_sheet(report), {
        header: 1,
        blankrows: true,
      }),
    );
  });

  it("styles header, titles and totals and freezes below the header", () => {
    const styleOf = (cell: string) =>
      Number(new RegExp(`<c r="${cell}" s="(\\d+)"`).exec(sheet)?.[1]);
    expect(styleOf("A4")).toBeGreaterThan(0);
    expect(styleOf("B4")).toBe(styleOf("A4"));
    expect(styleOf("A1")).toBeGreaterThan(0);
    expect(styleOf("B7")).toBeGreaterThan(0);
    expect(sheet).not.toMatch(/<c r="B5" s=/);
    expect(sheet).toContain(
      '<pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/>',
    );
    expect(styles).toContain("<font><b/>");
    expect(styles).toContain('patternType="solid"');
  });

  it("sizes columns to their content", () => {
    const width = Number(
      /<col min="2" max="2" width="([\d.]+)"/.exec(sheet)?.[1],
    );
    expect(width).toBeGreaterThanOrEqual("Bandung Raya Selatan".length);
  });

  it("follows an explicit look and keeps given widths", () => {
    const own = XLSX.utils.book_new();
    const s = XLSX.utils.aoa_to_sheet([
      ["a", "b"],
      ["c", "d"],
    ]);
    s["!cols"] = [{ wch: 30 }];
    XLSX.utils.book_append_sheet(own, setLook(s, { wrap: [1] }), "S");
    const out = writeXlsx(own);
    const xml = part(out, "/xl/worksheets/sheet1.xml");
    expect(xml).not.toContain("<pane");
    expect(part(out, "/xl/styles.xml")).toContain('wrapText="1"');
    const width = Number(
      /<col min="1" max="1" width="([\d.]+)"/.exec(xml)?.[1],
    );
    expect(Math.round(width)).toBe(31);
  });
});

describe("two-row header", () => {
  it("styles a group row and the column names below it", () => {
    expect(
      guessLook([
        ["Detail Transaction Customer"],
        [],
        ["Detail Resi", "Pengirim", "Penerima"],
        ["No.", "AWB No.", "Nama", "Alamat", "Nama", "Alamat"],
        [1, "JKT1", "A", "B", "C", "D"],
      ]),
    ).toEqual({ header: [2, 3], title: [0], bold: [], freeze: 4 });
  });

  it("does not take an all-text sample row as a second header", () => {
    expect(
      guessLook([
        ["Kode", "Nama", "Jenis"],
        ["1-1100", "Kas Kecil", "ASSET"],
      ]).header,
    ).toEqual([0]);
  });
});

import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import {
  appendGuideSheets,
  codeListRows,
  guideRows,
} from "@/lib/excel/template-guide";

const spec = {
  title: "Petunjuk Contoh",
  purpose: "Contoh.",
  steps: ["Isi data.", "Unggah."],
  columns: [
    { name: "Kolom A", need: "Wajib", format: "Teks", note: "Catatan A" },
    { name: "Kolom B", need: "Opsional", format: "Angka" },
  ],
  rules: ["Maksimal 10 baris."],
};

describe("template guide sheets", () => {
  it("lays out purpose, steps, columns and rules in order", () => {
    const flat = guideRows(spec).map((r) => String(r[0] ?? ""));
    const at = (label: string) => flat.indexOf(label);
    expect(flat[0]).toBe("Petunjuk Contoh");
    expect(at("CARA MEMAKAI")).toBeLessThan(at("ISI KOLOM"));
    expect(at("ISI KOLOM")).toBeLessThan(at("ATURAN FILE"));
    expect(guideRows(spec)).toContainEqual([
      "Kolom A",
      "Wajib",
      "Teks",
      "Catatan A",
    ]);
    expect(guideRows(spec)).toContainEqual([
      "Kolom B",
      "Opsional",
      "Angka",
      "",
    ]);
  });

  it("lists codes with a contents table and skips empty lists", () => {
    const rows = codeListRows([
      { title: "Moda", usedBy: "Moda Code", items: [{ id: 1, name: "DARAT" }] },
      { title: "Kosong", items: [] },
    ]);
    expect(rows).toContainEqual(["Moda", 1, "Moda Code"]);
    expect(rows).toContainEqual(["Code", "Nama"]);
    expect(rows).toContainEqual([1, "DARAT"]);
    expect(JSON.stringify(rows)).not.toContain("Kosong");
  });

  it("appends helper sheets after the data sheet", () => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      book,
      XLSX.utils.aoa_to_sheet([["Header"]]),
      "Data",
    );
    appendGuideSheets(book, spec, [
      { title: "Moda", items: [{ id: 2, name: "UDARA" }] },
    ]);
    expect(book.SheetNames).toEqual(["Data", "Petunjuk", "Keterangan"]);
  });

  it("omits Keterangan when there are no lists", () => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([[]]), "Data");
    appendGuideSheets(book, spec);
    expect(book.SheetNames).toEqual(["Data", "Petunjuk"]);
  });
});

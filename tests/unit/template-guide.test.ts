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

describe("data and related sections", () => {
  const full = {
    ...spec,
    data: [
      {
        name: "Cabang",
        menu: "Kantor > Kantor Cabang",
        use: "Asal",
        link: "Laporan cabang",
      },
    ],
    related: ["AWB tampil di On Site Outbound."],
  };

  it("lists each master with its menu, use and links before the rules", () => {
    const rows = guideRows(full);
    const flat = rows.map((r) => String(r[0] ?? ""));
    expect(flat.indexOf("ISI KOLOM")).toBeLessThan(
      flat.indexOf("DATA YANG DIPAKAI"),
    );
    expect(flat.indexOf("DATA YANG DIPAKAI")).toBeLessThan(
      flat.indexOf("HUBUNGAN DENGAN FITUR LAIN"),
    );
    expect(flat.indexOf("HUBUNGAN DENGAN FITUR LAIN")).toBeLessThan(
      flat.indexOf("ATURAN FILE"),
    );
    expect(rows).toContainEqual([
      "Cabang",
      "Kantor > Kantor Cabang",
      "Asal",
      "Laporan cabang",
    ]);
    expect(rows).toContainEqual(["-", "AWB tampil di On Site Outbound."]);
  });

  it("leaves both sections out when a spec has none", () => {
    const flat = guideRows(spec).map((r) => String(r[0] ?? ""));
    expect(flat).not.toContain("DATA YANG DIPAKAI");
    expect(flat).not.toContain("HUBUNGAN DENGAN FITUR LAIN");
  });
});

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

  it("puts the code lists side by side and skips empty lists", () => {
    const rows = codeListRows([
      { title: "Moda", usedBy: "Moda Code", items: [{ id: 1, name: "DARAT" }] },
      { title: "Kosong", items: [] },
      {
        title: "Service",
        usedBy: "Service Code",
        items: [
          { id: 4, name: "Cargo" },
          { id: 9, name: "EXPRESS" },
        ],
      },
    ]);
    expect(rows.slice(3)).toEqual([
      ["MODA (1)", "", "", "SERVICE (2)", ""],
      [
        "Dipakai di kolom: Moda Code",
        "",
        "",
        "Dipakai di kolom: Service Code",
        "",
      ],
      ["Code", "Nama", "", "Code", "Nama"],
      [1, "DARAT", "", 4, "Cargo"],
      ["", "", "", 9, "EXPRESS"],
    ]);
    expect(JSON.stringify(rows)).not.toContain("KOSONG");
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

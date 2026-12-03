import * as XLSX from "xlsx";

/**
 * Shared layout for the two helper sheets of every import template:
 *
 * - Petunjuk: what the file is for, how to use it, what each column needs.
 * - Keterangan: the code lists (id + name) the data sheet refers to.
 *
 * The data sheet stays first in the workbook because importers read it by
 * position; helper sheets only ever come after it.
 */

export type GuideColumn = {
  name: string;
  /** "Wajib", "Opsional" or a short condition such as "Wajib jika CASHSALES". */
  need: string;
  format: string;
  note?: string;
};

export type GuideSpec = {
  title: string;
  /** One or two sentences: what this file does. */
  purpose: string;
  /** Short numbered steps, in the order a person follows them. */
  steps: string[];
  columns: GuideColumn[];
  /** Rules that apply to the whole file (limits, what happens on error). */
  rules?: string[];
};

export type CodeList = {
  title: string;
  /** Name of the data-sheet column this list fills, shown above the table. */
  usedBy?: string;
  items: { id: number | string; name: string }[];
};

const section = (label: string) => [label.toUpperCase()];

/** Rows of the Petunjuk sheet. */
export function guideRows(spec: GuideSpec): (string | number)[][] {
  const rows: (string | number)[][] = [
    [spec.title],
    [spec.purpose],
    [],
    section("Cara memakai"),
    ...spec.steps.map((step, i) => [`${i + 1}.`, step]),
    [],
  ];
  if (spec.columns.length) {
    rows.push(
      section("Isi kolom"),
      ["Kolom", "Wajib?", "Format", "Penjelasan"],
      ...spec.columns.map((c) => [c.name, c.need, c.format, c.note ?? ""]),
      [],
    );
  }
  if (spec.rules?.length)
    rows.push(section("Aturan file"), ...spec.rules.map((r) => ["-", r]), []);
  return rows;
}

/** Rows of the Keterangan sheet: contents first, then one block per list. */
export function codeListRows(lists: CodeList[]): (string | number)[][] {
  const shown = lists.filter((l) => l.items.length);
  const rows: (string | number)[][] = [
    ["Daftar Kode"],
    [
      "Isi kolom bertanda Code di sheet isian dengan angka pada kolom Code di bawah. Nama hanya untuk membantu mencari.",
    ],
    [],
    section("Isi sheet ini"),
    ["Daftar", "Jumlah", "Dipakai di kolom"],
    ...shown.map((l) => [l.title, l.items.length, l.usedBy ?? ""]),
    [],
  ];
  for (const list of shown) {
    rows.push(
      [`${list.title.toUpperCase()} (${list.items.length})`],
      ...(list.usedBy ? [[`Dipakai di kolom: ${list.usedBy}`]] : []),
      ["Code", "Nama"],
      ...list.items.map((x) => [x.id, x.name]),
      [],
    );
  }
  if (!shown.length) rows.push(["Belum ada data master yang aktif."]);
  return rows;
}

/** Appends Petunjuk and, when lists exist, Keterangan after the data sheet. */
export function appendGuideSheets(
  book: XLSX.WorkBook,
  spec: GuideSpec,
  lists: CodeList[] = [],
  names: { guide?: string; lists?: string } = {},
) {
  const guide = XLSX.utils.aoa_to_sheet(guideRows(spec));
  guide["!cols"] = [{ wch: 26 }, { wch: 22 }, { wch: 28 }, { wch: 70 }];
  XLSX.utils.book_append_sheet(book, guide, names.guide ?? "Petunjuk");
  if (!lists.length) return;
  const sheet = XLSX.utils.aoa_to_sheet(codeListRows(lists));
  sheet["!cols"] = [{ wch: 30 }, { wch: 40 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(book, sheet, names.lists ?? "Keterangan");
}

import * as XLSX from "xlsx";
import { setLook } from "./tidy";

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

/** A master list used by the file: where it lives and what reads it. */
export type GuideData = {
  name: string;
  /** Menu where the list is maintained. */
  menu: string;
  /** What the list does in this file. */
  use: string;
  /** Other features that read the same data. */
  link: string;
};

export type GuideSpec = {
  title: string;
  /** One or two sentences: what this file does. */
  purpose: string;
  /** Short numbered steps, in the order a person follows them. */
  steps: string[];
  columns: GuideColumn[];
  /** Master lists the file uses (shown as "Data yang dipakai"). */
  data?: GuideData[];
  /** What happens after import and which features use the result. */
  related?: string[];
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
const DATA_HEADER = [
  "Data",
  "Diambil dari menu",
  "Untuk apa di file ini",
  "Hubungan dengan fitur lain",
];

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
  if (spec.data?.length)
    rows.push(
      section("Data yang dipakai"),
      DATA_HEADER,
      ...spec.data.map((d) => [d.name, d.menu, d.use, d.link]),
      [],
    );
  if (spec.related?.length)
    rows.push(
      section("Hubungan dengan fitur lain"),
      ...spec.related.map((r) => ["-", r]),
      [],
    );
  if (spec.rules?.length)
    rows.push(section("Aturan file"), ...spec.rules.map((r) => ["-", r]), []);
  return rows;
}

/** Row (0-based) of the Code / Nama header on the Keterangan sheet. */
export const LIST_HEADER_ROW = 5;

/**
 * Rows of the Keterangan sheet: every list side by side (Code, Nama, gap),
 * title and "Dipakai di kolom" above each, so lists read across.
 */
export function codeListRows(lists: CodeList[]): (string | number)[][] {
  const shown = lists.filter((l) => l.items.length);
  const rows: (string | number)[][] = [
    ["Daftar Kode"],
    [
      "Pilih dari dropdown di sheet isian, atau cari kode dan nama di sini. Sheet ini hanya bantuan dan tidak dibaca saat import.",
    ],
    [],
  ];
  if (!shown.length) {
    rows.push(["Belum ada data master yang aktif."]);
    return rows;
  }
  const line = (cell: (list: CodeList) => [string | number, string | number]) =>
    shown.flatMap((list, i) => [
      ...cell(list),
      ...(i < shown.length - 1 ? [""] : []),
    ]);
  rows.push(
    line((l) => [`${l.title.toUpperCase()} (${l.items.length})`, ""]),
    line((l) => [l.usedBy ? `Dipakai di kolom: ${l.usedBy}` : "", ""]),
    line(() => ["Code", "Nama"]),
  );
  const longest = Math.max(...shown.map((l) => l.items.length));
  for (let r = 0; r < longest; r++)
    rows.push(
      line((l) => {
        const item = l.items[r];
        return item ? [item.id, item.name] : ["", ""];
      }),
    );
  return rows;
}

/** Column widths for the side-by-side lists. */
function listWidths(lists: CodeList[]) {
  return lists
    .filter((l) => l.items.length)
    .flatMap((l) => {
      const code = Math.max(4, ...l.items.map((x) => String(x.id).length));
      const name = Math.max(
        l.title.length + 6,
        ...l.items.map((x) => x.name.length),
      );
      return [
        { wch: Math.min(code + 2, 16) },
        { wch: Math.min(Math.max(name + 2, 14), 40) },
        { wch: 3 },
      ];
    });
}

/** Appends Petunjuk and, when lists exist, Keterangan after the data sheet. */
export function appendGuideSheets(
  book: XLSX.WorkBook,
  spec: GuideSpec,
  lists: CodeList[] = [],
  names: { guide?: string; lists?: string } = {},
) {
  const rows = guideRows(spec);
  const guide = XLSX.utils.aoa_to_sheet(rows);
  guide["!cols"] = [{ wch: 28 }, { wch: 24 }, { wch: 26 }, { wch: 70 }];
  const header = rows.findIndex((r) => r[0] === "Kolom" && r[1] === "Wajib?");
  const dataHeader = rows.findIndex(
    (r) => r[0] === DATA_HEADER[0] && r[1] === DATA_HEADER[1],
  );
  const tables = [header, dataHeader].filter((i) => i >= 0);
  const lastRow =
    dataHeader >= 0
      ? dataHeader + (spec.data?.length ?? 0)
      : header + spec.columns.length;
  const sections = rows.flatMap((r, i) =>
    r.length === 1 && i > 0 && r[0] === String(r[0]).toUpperCase() ? [i] : [],
  );
  setLook(guide, {
    title: [0],
    bold: sections,
    header: tables,
    // Only the two tables wrap; steps and rules run across the row.
    wrap: [0, 1, 2, 3],
    wrapRows: tables.length ? [tables[0] + 1, lastRow] : [-1, -1],
  });
  XLSX.utils.book_append_sheet(book, guide, names.guide ?? "Petunjuk");
  if (!lists.length) return;
  const sheet = XLSX.utils.aoa_to_sheet(codeListRows(lists));
  const shown = lists.some((l) => l.items.length);
  if (shown) sheet["!cols"] = listWidths(lists);
  else sheet["!cols"] = [{ wch: 60 }];
  setLook(sheet, {
    title: [0],
    bold: shown ? [3] : [],
    header: shown ? [LIST_HEADER_ROW] : [],
    freeze: shown ? LIST_HEADER_ROW + 1 : 0,
  });
  XLSX.utils.book_append_sheet(book, sheet, names.lists ?? "Keterangan");
}

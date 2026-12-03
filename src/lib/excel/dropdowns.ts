import * as XLSX from "xlsx";

/**
 * Excel dropdowns (list data validation) for import templates.
 *
 * SheetJS Community writes cells but not data validation, so the workbook is
 * written as usual and the validation XML is then added to the data sheet
 * inside the .xlsx (a zip). The choices live in one hidden sheet, "Pilihan",
 * placed after every other sheet so importers that read the first sheet are
 * unaffected. A dropdown only helps while typing: importers still check every
 * value on the server, because a pasted value skips Excel's check.
 *
 * Two ways to show names instead of bare codes:
 * - byName: the dropdown sits on the provider's name column and a formula
 *   writes the matching code into the code column next to it (the column the
 *   importer reads).
 * - byCode: a code column with no name column shows "kode - nama"; importers
 *   read the part before " - " (codeOf).
 */

export type Dropdown = {
  /** Zero-based column on the data sheet. */
  column: number;
  /** First and last 1-based row the dropdown covers. */
  rows: [number, number];
  values: readonly (string | number)[];
  /** Header of this list on the hidden sheet. */
  title: string;
  /**
   * "stop" refuses a typed value that is not in the list. "warning" only
   * asks, for columns where the importer also accepts other spellings.
   */
  style?: "stop" | "warning";
  /** Writes the code of the chosen value (codes[i] for values[i]) here. */
  fill?: { column: number; codes: readonly (string | number)[] };
};

export type DropdownItem = { id: number | string; name: string };

export const CHOICE_SHEET = "Pilihan";
const ERROR_TITLE = "Tidak ada di daftar";
const ERROR_TEXT = "Pilih dari daftar. Daftar lengkap ada di sheet Keterangan.";

/** "kode - nama", the label of a byCode list. */
export const codeLabel = (item: DropdownItem) => `${item.id} - ${item.name}`;

/** The code of a "kode - nama" label; any other text is returned as is. */
export const codeOf = (text: string) => {
  const match = /^(\S+) - /.exec(text);
  return match ? match[1] : text;
};

/** Names, with " (kode)" added where two items share a name. */
export function nameLabels(items: readonly DropdownItem[]) {
  const count = new Map<string, number>();
  for (const x of items) {
    const key = x.name.trim().toUpperCase();
    count.set(key, (count.get(key) ?? 0) + 1);
  }
  return items.map((x) => {
    const name = x.name.trim();
    return (count.get(name.toUpperCase()) ?? 0) > 1 || !name
      ? `${name} (${x.id})`
      : name;
  });
}

/** Dropdown of names on `column`; the code goes to `codeColumn`. */
export function byName(
  column: number,
  codeColumn: number,
  rows: [number, number],
  title: string,
  items: readonly DropdownItem[],
): Dropdown {
  return {
    column,
    rows,
    title,
    values: nameLabels(items),
    fill: { column: codeColumn, codes: items.map((x) => x.id) },
  };
}

/** Dropdown of "kode - nama" on a code column without a name column. */
export function byCode(
  column: number,
  rows: [number, number],
  title: string,
  items: readonly DropdownItem[],
): Dropdown {
  // Warning, not stop: a bare code is still a valid entry.
  return {
    column,
    rows,
    title,
    values: items.map(codeLabel),
    style: "warning",
  };
}

/** Minimal view of SheetJS's bundled zip/CFB container. */
type ZipEntry = { content: Uint8Array; size: number };
type Zip = object;
const CFB = XLSX.CFB as {
  read: (data: Uint8Array, options: { type: "buffer" }) => Zip;
  find: (zip: Zip, path: string) => ZipEntry | null;
  write: (
    zip: Zip,
    options: { fileType: "zip"; type: "buffer"; compression: boolean },
  ) => Buffer;
};

/** Elements that must come after dataValidations in a worksheet. */
const AFTER = [
  "hyperlinks",
  "printOptions",
  "pageMargins",
  "pageSetup",
  "headerFooter",
  "rowBreaks",
  "colBreaks",
  "customProperties",
  "cellWatches",
  "ignoredErrors",
  "smartTags",
  "drawing",
  "legacyDrawing",
  "legacyDrawingHF",
  "picture",
  "oleObjects",
  "controls",
  "webPublishItems",
  "tableParts",
  "extLst",
];

const xmlText = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const letter = (index: number) => XLSX.utils.encode_col(index);

/** Adds the validation block to one worksheet's XML. */
export function withValidations(xml: string, validations: string[]) {
  if (!validations.length) return xml;
  if (xml.includes("<dataValidations"))
    throw new Error("Sheet already has data validation.");
  const block = `<dataValidations count="${validations.length}">${validations.join("")}</dataValidations>`;
  const at = AFTER.map((tag) => xml.search(new RegExp(`<${tag}[\\s/>]`)))
    .filter((i) => i >= 0)
    .sort((a, b) => a - b)[0];
  const end = at ?? xml.lastIndexOf("</worksheet>");
  if (end < 0) throw new Error("Worksheet XML not recognised.");
  return xml.slice(0, end) + block + xml.slice(end);
}

/** Excel literal for a kept value. */
const literal = (value: unknown) =>
  typeof value === "number"
    ? String(value)
    : `"${String(value ?? "").replace(/"/g, '""')}"`;

/**
 * Code cells for a byName dropdown. Each formula looks the chosen name up in
 * the hidden list. A code already in the cell (an export row, a sample row)
 * stays as the cached value and is kept when the name is empty or unknown.
 */
function fillCodes(
  sheet: XLSX.WorkSheet,
  d: Dropdown & { fill: NonNullable<Dropdown["fill"]> },
  names: string,
  codes: string,
) {
  const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
  for (let row = d.rows[0]; row <= d.rows[1]; row++) {
    const nameCell = `${letter(d.column)}${row}`;
    const address = `${letter(d.fill.column)}${row}`;
    const current = sheet[address] as XLSX.CellObject | undefined;
    const kept = current?.v ?? "";
    const keep = literal(kept);
    sheet[address] = {
      t: typeof kept === "number" ? "n" : "s",
      v: kept,
      f: `IF(${nameCell}="",${keep},IFERROR(INDEX(${codes},MATCH(${nameCell},${names},0)),${keep}))`,
    } as XLSX.CellObject;
    range.e.r = Math.max(range.e.r, row - 1);
    range.e.c = Math.max(range.e.c, d.fill.column, d.column);
  }
  sheet["!ref"] = XLSX.utils.encode_range(range);
}

type PlacedList = {
  title: string;
  values: readonly (string | number)[];
  codes?: readonly (string | number)[];
  at: number;
};

/**
 * Writes `book` as .xlsx with dropdowns on the sheet named `sheet`. Lists with
 * no values are skipped, so an empty master never yields an empty dropdown.
 */
export function writeWithDropdowns(
  book: XLSX.WorkBook,
  sheet: string,
  dropdowns: Dropdown[],
): Buffer {
  const used = dropdowns.filter((d) => d.values.length);
  const position = book.SheetNames.indexOf(sheet);
  if (!used.length || position < 0)
    return XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;

  // One hidden column per list title, plus a code column for byName lists.
  // Origin and Destination share one "Cabang" list.
  const lists: PlacedList[] = [];
  const listOf = new Map<string, PlacedList>();
  let next = 0;
  const placed = used.map((d) => {
    const key = JSON.stringify([d.title, d.values, d.fill?.codes]);
    let list = listOf.get(key);
    if (!list) {
      list = {
        title: d.title,
        values: d.values,
        codes: d.fill?.codes,
        at: next,
      };
      next += d.fill ? 2 : 1;
      lists.push(list);
      listOf.set(key, list);
    }
    const span = (col: number) =>
      `${CHOICE_SHEET}!$${letter(col)}$2:$${letter(col)}$${d.values.length + 1}`;
    return { d, values: span(list.at), codes: span(list.at + 1) };
  });
  const longest = Math.max(...lists.map((l) => l.values.length));
  const header: (string | null)[] = Array(next).fill(null);
  for (const l of lists) {
    header[l.at] = l.title;
    if (l.codes) header[l.at + 1] = `${l.title} (kode)`;
  }
  const grid: (string | number | null)[][] = [header];
  for (let row = 0; row < longest; row++) {
    const line: (string | number | null)[] = Array(next).fill(null);
    for (const l of lists) {
      line[l.at] = l.values[row] ?? null;
      if (l.codes) line[l.at + 1] = l.codes[row] ?? null;
    }
    grid.push(line);
  }
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet(grid),
    CHOICE_SHEET,
  );
  book.Workbook ??= {};
  book.Workbook.Sheets = book.SheetNames.map((name, i) => ({
    ...book.Workbook?.Sheets?.[i],
    name,
    Hidden:
      name === CHOICE_SHEET ? 1 : (book.Workbook?.Sheets?.[i]?.Hidden ?? 0),
  }));

  const data = book.Sheets[sheet];
  for (const p of placed)
    if (p.d.fill)
      fillCodes(
        data,
        p.d as Dropdown & { fill: NonNullable<Dropdown["fill"]> },
        p.values,
        p.codes,
      );

  const validations = placed.map(({ d, values }) => {
    const col = letter(d.column);
    const [from, to] = d.rows;
    return (
      `<dataValidation type="list" errorStyle="${d.style ?? "stop"}" allowBlank="1" showErrorMessage="1"` +
      ` errorTitle="${xmlText(ERROR_TITLE)}" error="${xmlText(ERROR_TEXT)}" sqref="${col}${from}:${col}${to}">` +
      `<formula1>${values}</formula1></dataValidation>`
    );
  });

  const written = XLSX.write(book, {
    type: "buffer",
    bookType: "xlsx",
  }) as Buffer;
  const zip = CFB.read(written, { type: "buffer" });
  // SheetJS names worksheet parts by sheet order: sheet1.xml, sheet2.xml...
  const entry = CFB.find(zip, `/xl/worksheets/sheet${position + 1}.xml`);
  if (!entry) throw new Error("Worksheet part not found.");
  const xml = withValidations(
    Buffer.from(entry.content).toString("utf8"),
    validations,
  );
  entry.content = Buffer.from(xml, "utf8");
  entry.size = entry.content.length;
  return CFB.write(zip, { fileType: "zip", type: "buffer", compression: true });
}

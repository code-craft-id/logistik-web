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
};

export const CHOICE_SHEET = "Pilihan";
const ERROR_TITLE = "Tidak ada di daftar";
const ERROR_TEXT =
  "Pilih dari daftar. Nama setiap kode ada di sheet Keterangan.";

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

  // One hidden column per list title; Origin and Destination share "Cabang".
  const lists: { title: string; values: readonly (string | number)[] }[] = [];
  const listOf = new Map<string, number>();
  const ranges = used.map((d) => {
    const key = JSON.stringify([d.title, d.values]);
    let index = listOf.get(key);
    if (index === undefined) {
      index = lists.push({ title: d.title, values: d.values }) - 1;
      listOf.set(key, index);
    }
    const col = letter(index);
    return `${CHOICE_SHEET}!$${col}$2:$${col}$${d.values.length + 1}`;
  });
  const longest = Math.max(...lists.map((l) => l.values.length));
  const choices = XLSX.utils.aoa_to_sheet([
    lists.map((l) => l.title),
    ...Array.from({ length: longest }, (_, row) =>
      lists.map((l) => l.values[row] ?? null),
    ),
  ]);
  XLSX.utils.book_append_sheet(book, choices, CHOICE_SHEET);
  book.Workbook ??= {};
  book.Workbook.Sheets = book.SheetNames.map((name, i) => ({
    ...book.Workbook?.Sheets?.[i],
    name,
    Hidden:
      name === CHOICE_SHEET ? 1 : (book.Workbook?.Sheets?.[i]?.Hidden ?? 0),
  }));

  const validations = used.map((d, i) => {
    const col = letter(d.column);
    const [from, to] = d.rows;
    return (
      `<dataValidation type="list" errorStyle="${d.style ?? "stop"}" allowBlank="1" showErrorMessage="1"` +
      ` errorTitle="${xmlText(ERROR_TITLE)}" error="${xmlText(ERROR_TEXT)}" sqref="${col}${from}:${col}${to}">` +
      `<formula1>${ranges[i]}</formula1></dataValidation>`
    );
  });

  const written = XLSX.write(book, {
    type: "buffer",
    bookType: "xlsx",
  }) as Buffer;
  const zip = CFB.read(written, { type: "buffer" });
  // SheetJS names worksheet parts by sheet order: sheet1.xml, sheet2.xml…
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

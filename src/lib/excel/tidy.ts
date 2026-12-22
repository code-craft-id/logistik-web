import * as XLSX from "xlsx";

/**
 * One writer for every .xlsx the app produces (templates, exports, reports).
 *
 * SheetJS Community writes values, widths and merges but no cell styles, so
 * the workbook is written as usual and the finished parts are then edited in
 * the .xlsx (a zip) through SheetJS's bundled CFB: bold header rows with a
 * light fill and border, bold titles and totals, wrapped text where asked,
 * header rows frozen while scrolling, and (from dropdowns.ts) list
 * validation. Cell values never change, so importers read the same data.
 */

export type SheetLook = {
  /** 0-based rows styled as column headers. */
  header?: number[];
  /** 0-based rows styled as titles. */
  title?: number[];
  /** 0-based rows in bold (sections, totals). */
  bold?: number[];
  /** 0-based columns whose text wraps (rows that are not header/title). */
  wrap?: number[];
  /** Limits wrapping to these 0-based rows (inclusive). */
  wrapRows?: [number, number];
  /** Rows kept on screen while scrolling (0 = none). */
  freeze?: number;
};

const looks = new WeakMap<XLSX.WorkSheet, SheetLook>();

/** Sets how a sheet looks; without it the writer guesses (guessLook). */
export function setLook<T extends XLSX.WorkSheet>(sheet: T, look: SheetLook) {
  looks.set(sheet, look);
  return sheet;
}

type Row = unknown[];
const filled = (row: Row | undefined) =>
  (row ?? []).filter((v) => v !== undefined && v !== null && v !== "");
const TOTAL = /^(grand\s*total|sub\s*total|total|hasil akhir|jumlah)\b/i;

/**
 * Header = first row near the top with two or more cells, all text. Rows
 * above it with one cell are titles. The same header repeated further down
 * (one block per day) is styled too, but then nothing is frozen.
 */
export function guessLook(rows: Row[]): SheetLook {
  const allText = (r: Row | undefined) => {
    const cells = filled(r);
    return cells.length >= 2 && cells.every((v) => typeof v === "string");
  };
  const at = rows.slice(0, 15).findIndex(allText);
  const bold = rows.flatMap((r, i) =>
    filled(r).some((v) => typeof v === "string" && TOTAL.test(v.trim()))
      ? [i]
      : [],
  );
  if (at < 0) {
    // No table (an empty report): the opening one-cell lines are titles.
    const top = rows.findIndex((r) => filled(r).length > 1);
    const title = rows
      .slice(0, Math.min(top < 0 ? rows.length : top, 5))
      .flatMap((r, i) => (filled(r).length === 1 ? [i] : []));
    return { title, bold };
  }
  // A group row (Pengirim, Penerima, ...) above the column names: the next
  // row has more labels, so both rows are the header.
  let last = at;
  while (
    allText(rows[last + 1]) &&
    filled(rows[last + 1]).length > filled(rows[last]).length
  )
    last++;
  const keys = rows.slice(at, last + 1).map((r) => JSON.stringify(filled(r)));
  const header = rows.flatMap((_, i) =>
    keys.every((key, k) => JSON.stringify(filled(rows[i + k])) === key)
      ? keys.map((_, k) => i + k)
      : [],
  );
  const title = rows
    .slice(0, at)
    .flatMap((r, i) => (filled(r).length === 1 ? [i] : []));
  return {
    header,
    title,
    bold: bold.filter((i) => !header.includes(i)),
    freeze: header.length === keys.length ? last + 1 : 0,
  };
}

const textWidth = (v: unknown) => {
  if (v === undefined || v === null || v === "") return 0;
  if (v instanceof Date) return 10;
  if (typeof v === "number")
    return String(Math.round(v * 100) / 100).length + 1;
  return Math.max(
    ...String(v)
      .split("\n")
      .map((line) => line.length),
  );
};

/** Column widths from content, skipping titles and merged cells. */
function autofit(sheet: XLSX.WorkSheet, rows: Row[], look: SheetLook) {
  const merged = new Set<string>();
  for (const m of sheet["!merges"] ?? [])
    for (let r = m.s.r; r <= m.e.r; r++)
      for (let c = m.s.c; c <= m.e.c; c++) merged.add(`${r}:${c}`);
  const skip = new Set(look.title ?? []);
  const widths: number[] = [];
  rows.forEach((row, r) => {
    if (skip.has(r)) return;
    (row ?? []).forEach((v, c) => {
      if (merged.has(`${r}:${c}`)) return;
      widths[c] = Math.max(widths[c] ?? 0, textWidth(v));
    });
  });
  sheet["!cols"] = Array.from(widths, (w, c) => ({
    wch: (look.wrap ?? []).includes(c)
      ? Math.min(Math.max(w ?? 0, 8) + 2, 70)
      : Math.min(Math.max(w ?? 0, 6) + 2, 50),
  }));
}

/* ---------- styles.xml ---------- */

type Kind = "header" | "title" | "bold" | "wrap";

class Styles {
  private xml: string;
  private xfs: string[];
  private made = new Map<string, number>();
  private font = { bold: -1, title: -1 };
  private fill = -1;
  private border = -1;

  constructor(xml: string) {
    this.xml = xml;
    const block = /<cellXfs count="\d+">([\s\S]*?)<\/cellXfs>/.exec(xml);
    if (!block) throw new Error("styles.xml not recognised.");
    this.xfs = block[1].match(/<xf\b[^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g) ?? [];
  }

  private append(tag: string, item: string) {
    const re = new RegExp(`<${tag} count="(\\d+)">([\\s\\S]*?)</${tag}>`);
    const m = re.exec(this.xml);
    if (!m) throw new Error(`styles.xml has no ${tag}.`);
    const count = Number(m[1]);
    this.xml = this.xml.replace(
      re,
      `<${tag} count="${count + 1}">${m[2]}${item}</${tag}>`,
    );
    return count;
  }

  private fonts() {
    if (this.font.bold >= 0) return;
    const first =
      /<fonts count="\d+"><font>([\s\S]*?)<\/font>/.exec(this.xml)?.[1] ??
      '<sz val="12"/><name val="Calibri"/>';
    this.font.bold = this.append("fonts", `<font><b/>${first}</font>`);
    this.font.title = this.append(
      "fonts",
      `<font><b/>${first.replace(/<sz val="[^"]*"\/>/, '<sz val="14"/>')}</font>`,
    );
    this.fill = this.append(
      "fills",
      '<fill><patternFill patternType="solid"><fgColor rgb="FFDDEBF7"/><bgColor indexed="64"/></patternFill></fill>',
    );
    const side = (s: string) =>
      `<${s} style="thin"><color rgb="FF9BB7D9"/></${s}>`;
    this.border = this.append(
      "borders",
      `<border>${side("left")}${side("right")}${side("top")}${side("bottom")}<diagonal/></border>`,
    );
  }

  /** Style id for a cell that had style `base`, keeping its number format. */
  id(base: number, kind: Kind) {
    const key = `${base}:${kind}`;
    const known = this.made.get(key);
    if (known !== undefined) return known;
    this.fonts();
    const numFmt = /numFmtId="(\d+)"/.exec(this.xfs[base] ?? "")?.[1] ?? "0";
    const font =
      kind === "title" ? this.font.title : kind === "wrap" ? 0 : this.font.bold;
    const header = kind === "header";
    const align = header
      ? '<alignment vertical="center"/>'
      : kind === "wrap"
        ? '<alignment vertical="top" wrapText="1"/>'
        : "";
    const xf =
      `<xf numFmtId="${numFmt}" fontId="${font}" fillId="${header ? this.fill : 0}" borderId="${header ? this.border : 0}" xfId="0"` +
      ` applyNumberFormat="1" applyFont="1"${header ? ' applyFill="1" applyBorder="1"' : ""}${align ? ' applyAlignment="1"' : ""}>${align}</xf>`;
    const id = this.append("cellXfs", xf);
    this.xfs.push(xf);
    this.made.set(key, id);
    return id;
  }

  toString() {
    return this.xml;
  }
}

/* ---------- worksheet XML ---------- */

const colIndex = (letters: string) =>
  [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

function styleCells(xml: string, look: SheetLook, styles: Styles) {
  const header = new Set(look.header ?? []);
  const title = new Set(look.title ?? []);
  const bold = new Set(look.bold ?? []);
  const wrap = new Set(look.wrap ?? []);
  const [wrapFrom, wrapTo] = look.wrapRows ?? [0, Number.POSITIVE_INFINITY];
  if (!header.size && !title.size && !bold.size && !wrap.size) return xml;
  return xml.replace(
    /<c r="([A-Z]+)(\d+)"([^>]*?)(\/?)>/g,
    (all, col: string, row: string, attrs: string, close: string) => {
      const r = Number(row) - 1;
      const kind: Kind | undefined = header.has(r)
        ? "header"
        : title.has(r)
          ? "title"
          : bold.has(r)
            ? "bold"
            : wrap.has(colIndex(col)) && r >= wrapFrom && r <= wrapTo
              ? "wrap"
              : undefined;
      if (!kind) return all;
      const base = Number(/ s="(\d+)"/.exec(attrs)?.[1] ?? 0);
      const rest = attrs.replace(/ s="\d+"/, "");
      return `<c r="${col}${row}" s="${styles.id(base, kind)}"${rest}${close}>`;
    },
  );
}

function freezeRows(xml: string, rows: number) {
  if (!rows) return xml;
  return xml.replace(
    /<sheetView workbookViewId="0"\/>/,
    `<sheetView workbookViewId="0"><pane ySplit="${rows}" topLeftCell="A${rows + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/></sheetView>`,
  );
}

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

/** Adds a data validation block to one worksheet's XML. */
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

/* ---------- writer ---------- */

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
const text = (entry: ZipEntry) => Buffer.from(entry.content).toString("utf8");
const put = (entry: ZipEntry, value: string) => {
  entry.content = Buffer.from(value, "utf8");
  entry.size = entry.content.length;
};

/**
 * Writes `book` as a tidy .xlsx. `validations` adds data validation XML per
 * sheet name (dropdowns.ts).
 */
export function writeXlsx(
  book: XLSX.WorkBook,
  validations: Record<string, string[]> = {},
): Buffer {
  const plan = book.SheetNames.map((name) => {
    const sheet = book.Sheets[name];
    const rows = XLSX.utils.sheet_to_json<Row>(sheet, {
      header: 1,
      blankrows: true,
      raw: true,
    });
    const look = looks.get(sheet) ?? guessLook(rows);
    if (!sheet["!cols"]) autofit(sheet, rows, look);
    return { name, look };
  });
  const written = XLSX.write(book, {
    type: "buffer",
    bookType: "xlsx",
  }) as Buffer;
  const zip = CFB.read(written, { type: "buffer" });
  const stylesEntry = CFB.find(zip, "/xl/styles.xml");
  if (!stylesEntry) throw new Error("styles.xml not found.");
  const styles = new Styles(text(stylesEntry));
  plan.forEach(({ name, look }, i) => {
    // SheetJS names worksheet parts by sheet order: sheet1.xml, sheet2.xml...
    const entry = CFB.find(zip, `/xl/worksheets/sheet${i + 1}.xml`);
    if (!entry) throw new Error("Worksheet part not found.");
    let xml = styleCells(text(entry), look, styles);
    xml = freezeRows(xml, look.freeze ?? 0);
    xml = withValidations(xml, validations[name] ?? []);
    put(entry, xml);
  });
  put(stylesEntry, styles.toString());
  return CFB.write(zip, { fileType: "zip", type: "buffer", compression: true });
}

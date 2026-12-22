import * as XLSX from "xlsx";

/**
 * Excel imports accept up to 2 MB, which can still hold hundreds of
 * thousands of rows. Every import reads at most SHEET_ROW_CAP rows per
 * sheet (room for its own data limit plus blank or note rows) instead of
 * converting the whole sheet, and refuses a data sheet that goes beyond.
 */
export const SHEET_ROW_CAP = 5000;

export const SHEET_TOO_LONG = `File lebih dari ${SHEET_ROW_CAP.toLocaleString("id-ID")} baris. Hapus baris kosong di bawah data atau bagi file.`;

/** XLSX.read with the row cap; other options as the caller needs. */
export function readBoundedWorkbook(
  bytes: Uint8Array,
  options: XLSX.ParsingOptions = {},
) {
  return XLSX.read(bytes, {
    type: "array",
    ...options,
    sheetRows: SHEET_ROW_CAP + 1,
  });
}

/** True when the sheet had more rows than were read. */
export function sheetWasCut(sheet: XLSX.WorkSheet | undefined) {
  const full = sheet?.["!fullref"] ?? sheet?.["!ref"];
  return !!full && XLSX.utils.decode_range(full).e.r >= SHEET_ROW_CAP;
}

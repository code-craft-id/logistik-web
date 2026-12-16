import { describe, expect, it, vi } from "vitest";
import * as XLSX from "xlsx";
import {
  CASH_COLUMNS,
  parseCashFile,
} from "../../src/features/finance/server/cash-import";
import {
  assertComplete,
  capRows,
  tooManyRowsMessage,
} from "../../src/features/reports/server/row-limit";
import { shipmentStatusRange } from "../../src/features/shipments/server/status-list";
import {
  readBoundedWorkbook,
  SHEET_ROW_CAP,
  sheetWasCut,
} from "../../src/lib/excel/bounded-read";

// Pure helpers only: no database.
vi.mock("@/lib/db", () => ({ prisma: {} }));

const xlsx = (rows: unknown[][]) => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), "Data");
  return new Uint8Array(
    XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer,
  );
};

describe("Status Pengantaran date range", () => {
  it("defaults to the last 30 days", () => {
    expect(shipmentStatusRange({}, "2026-12-16")).toEqual({
      from: "2026-11-17",
      to: "2026-12-16",
    });
  });
  it("swaps a reversed range and caps it at 366 days", () => {
    expect(
      shipmentStatusRange(
        { from: "2026-12-10", to: "2026-12-01" },
        "2026-12-16",
      ),
    ).toEqual({ from: "2026-12-01", to: "2026-12-10" });
    expect(
      shipmentStatusRange(
        { from: "2020-01-01", to: "2026-12-16" },
        "2026-12-16",
      ).from,
    ).toBe("2025-12-16");
  });
  it("ignores dates that are not real calendar days", () => {
    expect(
      shipmentStatusRange({ from: "2026-02-31", to: "x" }, "2026-03-31"),
    ).toEqual({ from: "2026-03-02", to: "2026-03-31" });
  });
});

describe("report row limit", () => {
  it("flags a cut read instead of dropping rows silently", () => {
    expect(capRows([1, 2, 3], 2)).toEqual({ rows: [1, 2], truncated: true });
    expect(capRows([1, 2], 2)).toEqual({ rows: [1, 2], truncated: false });
  });
  it("refuses a cut export with 422 and a narrow-the-filter message", () => {
    expect(() => assertComplete(true, 5000)).toThrow(tooManyRowsMessage(5000));
    try {
      assertComplete(true);
    } catch (error) {
      expect((error as { status: number }).status).toBe(422);
    }
    expect(() => assertComplete(false)).not.toThrow();
  });
});

describe("bounded Excel read", () => {
  it("reads at most the row cap and reports the cut", () => {
    const long = readBoundedWorkbook(
      xlsx(Array.from({ length: SHEET_ROW_CAP + 50 }, (_, i) => [i])),
    );
    const sheet = long.Sheets.Data;
    expect(sheetWasCut(sheet)).toBe(true);
    expect(
      XLSX.utils.sheet_to_json(sheet, { header: 1 }).length,
    ).toBeLessThanOrEqual(SHEET_ROW_CAP + 1);
    expect(sheetWasCut(readBoundedWorkbook(xlsx([[1], [2]])).Sheets.Data)).toBe(
      false,
    );
  });
  it("import refuses a sheet longer than the cap", () => {
    const rows = [
      [...CASH_COLUMNS],
      ...Array.from({ length: SHEET_ROW_CAP + 10 }, () => [""]),
      ["2026-07-08", "X", "1", "", "", "D", "1"],
    ];
    expect(() => parseCashFile(xlsx(rows))).toThrow(/lebih dari/);
  });
});

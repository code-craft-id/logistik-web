import { describe, expect, it } from "vitest";
import {
  readDimensionRows,
  toStoredDimensionRows,
} from "../../src/features/bookings/dimension-rows";
import { ticketAttachmentInput } from "../../src/features/ticketing/contracts";

describe("Dimensi rows kept per koli", () => {
  it("stores Biaya Packing only for ticked koli and Keterangan as typed", () => {
    expect(toStoredDimensionRows(undefined)).toBeUndefined();
    expect(toStoredDimensionRows([])).toBeUndefined();
    expect(
      toStoredDimensionRows([
        { length: "10", width: "10", height: "10", kilo: "1", packing: "500" },
        {
          length: "20",
          width: null,
          height: "5",
          kilo: "2",
          packed: true,
          packing: "15000",
          note: "  kayu ",
        },
      ]),
    ).toEqual([
      {
        length: "10",
        width: "10",
        height: "10",
        kilo: "1",
        packed: false,
        packing: null,
        note: null,
      },
      {
        length: "20",
        width: null,
        height: "5",
        kilo: "2",
        packed: true,
        packing: "15000",
        note: "kayu",
      },
    ]);
  });

  it("reads stored JSON defensively", () => {
    expect(readDimensionRows(null)).toEqual([]);
    expect(readDimensionRows({ length: "1" })).toEqual([]);
    expect(
      readDimensionRows([
        "x",
        null,
        [1],
        { length: "1", packed: "yes", note: 5, kilo: "x".repeat(30) },
      ]),
    ).toEqual([
      {
        length: "1",
        width: null,
        height: null,
        kilo: null,
        packed: false,
        packing: null,
        note: null,
      },
    ]);
  });
});

describe("Ticket Upload File and Picture", () => {
  it("takes FILE or PICTURE with an optional Detail", () => {
    expect(
      ticketAttachmentInput.parse({
        ticketId: "7",
        kind: "PICTURE",
        detail: " layar ",
      }),
    ).toEqual({ ticketId: 7, kind: "PICTURE", detail: "layar" });
    expect(
      ticketAttachmentInput.parse({ ticketId: 7, kind: "FILE", detail: "" })
        .detail,
    ).toBeNull();
    expect(
      ticketAttachmentInput.safeParse({ ticketId: 7, kind: "PDF" }).success,
    ).toBe(false);
  });
});

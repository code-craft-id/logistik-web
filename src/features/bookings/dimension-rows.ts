/**
 * Per-koli rows of the provider's Dimensi popup as stored in
 * bookings.dimension_rows / transactions.dimension_rows (JSONB array).
 */
export type StoredDimensionRow = {
  length: string | null;
  width: string | null;
  height: string | null;
  kilo: string | null;
  packed: boolean;
  packing: string | null;
  note: string | null;
};

type InputRow = {
  length?: string | null;
  width?: string | null;
  height?: string | null;
  kilo?: string | null;
  packed?: boolean;
  packing?: string | null;
  note?: string;
};

/** Rows as validated by the booking schemas, ready to store (or none). */
export function toStoredDimensionRows(
  rows: readonly InputRow[] | undefined,
): StoredDimensionRow[] | undefined {
  if (!rows?.length) return undefined;
  return rows.map((row) => ({
    length: row.length ?? null,
    width: row.width ?? null,
    height: row.height ?? null,
    kilo: row.kilo ?? null,
    packed: row.packed === true,
    packing: row.packed ? (row.packing ?? null) : null,
    note: row.note?.trim() || null,
  }));
}

const text = (value: unknown, max: number) =>
  typeof value === "string" && value.length <= max ? value : null;

/** Reads the stored JSON defensively; anything not shaped like a row drops. */
export function readDimensionRows(value: unknown): StoredDimensionRow[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 100).flatMap((raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
    const row = raw as Record<string, unknown>;
    return [
      {
        length: text(row.length, 20),
        width: text(row.width, 20),
        height: text(row.height, 20),
        kilo: text(row.kilo, 20),
        packed: row.packed === true,
        packing: text(row.packing, 20),
        note: text(row.note, 200),
      },
    ];
  });
}

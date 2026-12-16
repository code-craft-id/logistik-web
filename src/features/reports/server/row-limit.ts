import { IdentityError } from "@/features/identity/server/access";

/**
 * Row limits for report pages and exports. A report reads one row more than
 * its limit so it knows when the result was cut; it never cuts silently:
 * pages show a warning and keep totals from a separate SQL aggregate, and
 * exports refuse with 422 so the user narrows the filter.
 */
export const REPORT_ROW_LIMIT = 5000;

export const tooManyRowsMessage = (limit = REPORT_ROW_LIMIT) =>
  `Hasil melebihi ${limit.toLocaleString("id-ID")} baris. Persempit filter laporan.`;

/** Keep the first `limit` rows of a `limit + 1` read and flag the cut. */
export function capRows<T>(rows: T[], limit = REPORT_ROW_LIMIT) {
  return { rows: rows.slice(0, limit), truncated: rows.length > limit };
}

/** Exports must be complete: refuse a cut result instead of writing it. */
export function assertComplete(truncated: boolean, limit = REPORT_ROW_LIMIT) {
  if (truncated)
    throw new IdentityError("EXPORT_LIMIT", 422, tooManyRowsMessage(limit));
}

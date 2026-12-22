import { formatRupiah } from "@/lib/format/rupiah";
import { readDimensionRows } from "../dimension-rows";

/**
 * Detail Dimensi: the per-koli rows typed in the provider's Dimensi popup
 * (Panjang, Lebar, Tinggi, Berat, Biaya Packing, Keterangan). Nothing is
 * shown when the popup was not used.
 */
export function DimensionRowsTable({
  value,
  className = "",
}: {
  value: unknown;
  className?: string;
}) {
  const rows = readDimensionRows(value);
  if (!rows.length) return null;
  return (
    <section className={`min-w-0 space-y-2 ${className}`}>
      <h2 className="font-medium">Detail Dimensi</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-sm">
          <thead>
            <tr className="border-b text-left">
              {[
                "Koli",
                "Panjang",
                "Lebar",
                "Tinggi",
                "Berat (Kg)",
                "Biaya Packing",
                "Keterangan",
              ].map((h) => (
                <th key={h} className="p-1 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: one fixed row per koli
              <tr key={i} className="border-b last:border-0">
                <td className="p-1 tabular-nums">{i + 1}</td>
                <td className="p-1 tabular-nums">{row.length ?? "-"}</td>
                <td className="p-1 tabular-nums">{row.width ?? "-"}</td>
                <td className="p-1 tabular-nums">{row.height ?? "-"}</td>
                <td className="p-1 tabular-nums">{row.kilo ?? "-"}</td>
                <td className="p-1 tabular-nums">
                  {row.packed ? formatRupiah(row.packing ?? "0") : "-"}
                </td>
                <td className="p-1 [overflow-wrap:anywhere]">
                  {row.note ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

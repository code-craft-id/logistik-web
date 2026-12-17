"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type DimensionResult = {
  volume: string;
  kilo: string;
  /** Terberat: sum over koli of max(volume, berat) (provider "Berat diambil"). */
  chargeable: string;
  /** Sum of Biaya Packing over ticked koli; "" when no koli is ticked. */
  packingFee: string;
  rows: Omit<Row, "editable">[];
};
type Row = {
  length: string;
  width: string;
  height: string;
  kilo: string;
  packed: boolean;
  packing: string;
  /** UI only: "Change" unlocks the Biaya Packing amount, as on the provider. */
  editable: boolean;
  note: string;
};
const empty: Row = {
  length: "",
  width: "",
  height: "",
  kilo: "",
  packed: false,
  packing: "0",
  editable: false,
  note: "",
};
const num = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const fixed = (n: number, d: number) =>
  String(Math.round(n * 10 ** d) / 10 ** d);

/** Divider of a Moda (text in master data); 0 when not a positive number. */
export const modeDivider = (divider: string | null | undefined) =>
  num(divider ?? "");

/**
 * Dimensi as in the provider's Tambah Booking popup: one row per koli with
 * Panjang, Lebar, Tinggi (cm), Volume, Berat (Kg), Berat diambil, Biaya
 * Packing (tick, amount, "Change") and Keterangan, a Copy button per row and
 * Copy All in the header. Volume = P x L x T / Moda divider (D-26: DARAT
 * 4000, UDARA 6000, LAUT 1000000). "Berikutnya" fills Volume, Berat,
 * Terberat and Biaya Packing (sum of ticked koli); the server recalculates
 * the price as usual.
 *
 * With `toggle`, the trigger is "Use Dimensi" first; pressing it shows
 * "Manual" and "Dimensi" like the provider, and "Manual" goes back to typing
 * Volume and Berat by hand (onManual clears the per-koli rows).
 */
export function DimensionDialog({
  koli,
  divider,
  modeName,
  onApply,
  onManual,
  toggle = false,
}: {
  koli: number;
  divider: number;
  modeName: string | null;
  onApply: (result: DimensionResult) => void;
  onManual?: () => void;
  /** Tambah Booking: "Use Dimensi" opens Manual / Dimensi like the provider. */
  toggle?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [useDims, setUseDims] = useState(!toggle);
  const [rows, setRows] = useState<Row[]>([]);
  const count = Math.min(Math.max(1, Math.trunc(koli) || 1), 100);
  const openDialog = () => {
    setRows((prev) =>
      Array.from({ length: count }, (_, i) => prev[i] ?? { ...empty }),
    );
    setOpen(true);
  };
  const patch = (i: number, change: Partial<Row>) =>
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...change } : r)));
  const volumeOf = (r: Row) =>
    divider > 0 ? (num(r.length) * num(r.width) * num(r.height)) / divider : 0;
  const totalVolume = rows.reduce((t, r) => t + volumeOf(r), 0);
  const totalKilo = rows.reduce((t, r) => t + num(r.kilo), 0);
  const takenOf = (r: Row) => Math.max(volumeOf(r), num(r.kilo));
  // Provider: Terberat = sum of each koli's "Berat diambil".
  const heaviest = rows.reduce((t, r) => t + takenOf(r), 0);
  const anyPacked = rows.some((r) => r.packed);
  const totalPacking = rows.reduce(
    (t, r) => t + (r.packed ? num(r.packing) : 0),
    0,
  );
  // Copy carries the whole koli (sizes, berat, packing, keterangan).
  const copyRow = (from: number, to: number[]) =>
    setRows((prev) =>
      prev.map((r, j) => (to.includes(j) ? { ...prev[from] } : r)),
    );
  // Short number boxes: sizes in cm and berat in kg fit in about 7 digits.
  const cell =
    "min-h-11 w-20 rounded-md border border-input bg-background px-2 text-right text-sm tabular-nums";
  const readOnlyCell = `${cell} bg-muted`;
  return (
    <>
      {useDims ? (
        <div className="flex flex-wrap gap-2">
          {toggle && (
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => {
                setUseDims(false);
                setRows([]);
                onManual?.();
              }}
            >
              Manual
            </Button>
          )}
          <Button
            type="button"
            className="min-h-11"
            onClick={openDialog}
            aria-label="Dimensi per koli"
          >
            Dimensi
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          className="min-h-11"
          onClick={() => setUseDims(true)}
        >
          Use Dimensi
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-6xl">
          <DialogHeader>
            <DialogTitle>Dimensi</DialogTitle>
            <DialogDescription>
              {divider > 0
                ? `Volume = Panjang × Lebar × Tinggi (cm) ÷ ${divider} (Moda ${modeName ?? "-"}).`
                : "Pilih Via Moda yang punya pembagi (Master Moda) agar volume terhitung."}
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] text-sm">
              <thead>
                <tr className="text-left">
                  {[
                    "Koli",
                    "Panjang",
                    "Lebar",
                    "Tinggi",
                    "Volume",
                    "Berat (Kg)",
                    "Berat diambil",
                    "Biaya Packing",
                    "Keterangan",
                  ].map((h) => (
                    <th key={h} className="p-1 font-medium">
                      {h}
                    </th>
                  ))}
                  <th className="p-1">
                    {rows.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11"
                        onClick={() =>
                          copyRow(
                            0,
                            rows.map((_, j) => j).filter((j) => j > 0),
                          )
                        }
                      >
                        Copy All
                      </Button>
                    )}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: one fixed row per koli
                  <tr key={i}>
                    <td className="p-1 tabular-nums">{i + 1}</td>
                    {(["length", "width", "height"] as const).map((k) => (
                      <td key={k} className="p-1">
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          aria-label={`${k === "length" ? "Panjang" : k === "width" ? "Lebar" : "Tinggi"} koli ${i + 1}`}
                          value={r[k]}
                          onChange={(e) => patch(i, { [k]: e.target.value })}
                          className={cell}
                        />
                      </td>
                    ))}
                    <td className="p-1">
                      <input
                        readOnly
                        tabIndex={-1}
                        aria-label={`Volume koli ${i + 1}`}
                        value={fixed(volumeOf(r), 3)}
                        className={readOnlyCell}
                      />
                    </td>
                    <td className="p-1">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        aria-label={`Berat koli ${i + 1}`}
                        value={r.kilo}
                        onChange={(e) => patch(i, { kilo: e.target.value })}
                        className={cell}
                      />
                    </td>
                    <td className="p-1">
                      <input
                        readOnly
                        tabIndex={-1}
                        aria-label={`Berat diambil koli ${i + 1}`}
                        value={fixed(takenOf(r), 2)}
                        className={readOnlyCell}
                      />
                    </td>
                    <td className="p-1">
                      <div className="flex items-center gap-1">
                        <input
                          type="checkbox"
                          aria-label={`Packing koli ${i + 1}`}
                          checked={r.packed}
                          onChange={(e) =>
                            patch(i, {
                              packed: e.target.checked,
                              editable: e.target.checked ? r.editable : false,
                            })
                          }
                          className="size-5"
                        />
                        <input
                          type="number"
                          min="0"
                          step="1"
                          aria-label={`Biaya packing koli ${i + 1}`}
                          readOnly={!r.editable}
                          value={r.packing}
                          onChange={(e) =>
                            patch(i, { packing: e.target.value })
                          }
                          className={`${r.editable ? cell : readOnlyCell} w-28`}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          className="min-h-11"
                          disabled={!r.packed || r.editable}
                          aria-label={`Ubah biaya packing koli ${i + 1}`}
                          onClick={() => patch(i, { editable: true })}
                        >
                          Change
                        </Button>
                      </div>
                    </td>
                    <td className="p-1">
                      <input
                        type="text"
                        maxLength={200}
                        aria-label={`Keterangan koli ${i + 1}`}
                        value={r.note}
                        onChange={(e) => patch(i, { note: e.target.value })}
                        className="min-h-11 w-40 rounded-md border border-input bg-background px-2 text-sm"
                      />
                    </td>
                    <td className="p-1">
                      {i < rows.length - 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          className="min-h-11"
                          aria-label={`Salin koli ${i + 1} ke koli ${i + 2}`}
                          onClick={() => copyRow(i, [i + 1])}
                        >
                          Copy
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t font-medium">
                  <td colSpan={4} className="p-1 text-right">
                    Total
                  </td>
                  <td className="p-1 tabular-nums">{fixed(totalVolume, 3)}</td>
                  <td className="p-1 tabular-nums">{fixed(totalKilo, 2)}</td>
                  <td className="p-1 tabular-nums">{fixed(heaviest, 2)}</td>
                  <td className="p-1">
                    <input
                      readOnly
                      tabIndex={-1}
                      aria-label="Total biaya packing"
                      value={fixed(totalPacking, 0)}
                      className={`${readOnlyCell} w-28`}
                    />
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="dimensi-terberat" className="font-medium">
              Terberat (Kg)
            </label>
            <input
              id="dimensi-terberat"
              readOnly
              value={fixed(heaviest, 2)}
              className={`${readOnlyCell} w-28`}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              className="min-h-11"
              onClick={() => {
                onApply({
                  volume: totalVolume ? fixed(totalVolume, 3) : "",
                  kilo: totalKilo ? fixed(totalKilo, 2) : "",
                  chargeable: heaviest ? fixed(heaviest, 2) : "",
                  packingFee: anyPacked ? fixed(totalPacking, 0) : "",
                  rows: rows.map(
                    ({
                      length,
                      width,
                      height,
                      kilo,
                      packed,
                      packing,
                      note,
                    }) => ({
                      length,
                      width,
                      height,
                      kilo,
                      packed,
                      packing: packed ? packing : "0",
                      note,
                    }),
                  ),
                });
                setOpen(false);
              }}
            >
              Berikutnya
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

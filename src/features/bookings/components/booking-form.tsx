"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { ComboSelect } from "@/components/ui/combo-select";
import { MoneyInput } from "@/components/ui/money-input";
import { businessDateString } from "@/lib/date/business-date";
import { formatRupiah } from "@/lib/format/rupiah";
import { createBookingAction } from "../actions";
import { CustomerPicker, DistrictPicker } from "./customer-picker";
import { DimensionDialog, modeDivider } from "./dimension-dialog";

type BookingActionError =
  | "UNAUTHENTICATED"
  | "FORBIDDEN_BRANCH"
  | "VALIDATION"
  | "CONFLICT"
  | "UNKNOWN";

function getErrorMessage(error: BookingActionError) {
  switch (error) {
    case "UNAUTHENTICATED":
      return "Sesi Anda berakhir. Silakan masuk kembali.";
    case "FORBIDDEN_BRANCH":
      return "Anda tidak punya akses ke cabang, customer atau marketing yang dipilih. Pilih yang milik cabang Anda.";
    case "VALIDATION":
      return "Data booking belum lengkap atau tidak valid. Periksa Asal dan Tujuan (wajib), Pickup By (harus kurir cabang asal), pilihan master yang aktif, dan angka koli/berat/volume/harga.";
    case "CONFLICT":
      return "Nomor booking sudah dipakai. Gunakan nomor lain atau kembali ke nomor otomatis.";
    default:
      return "Booking belum tersimpan karena kesalahan sistem. Coba lagi; jika berulang, hubungi admin.";
  }
}

type Option = { id: number; name: string };
export type BookingFormOptions = {
  branches: Option[];
  destinations?: Option[];
  customers: Option[];
  nextBooking?: Record<number, string>;
  deliveryServices?: Option[];
  goodsTypes?: Option[];
  transportModes?: (Option & { divider?: string })[];
  costTypes?: Option[];
  couriers?: (Option & { branchId: number | null })[];
  marketing?: Option[];
  consignees?: (Option & { address: string; phone: string })[];
  tariffs?: {
    originBranchId: number;
    destinationBranchId: number;
    deliveryServiceId: number | null;
    pricePerKg: string;
    minWeight: string;
    /** Lead time in days, shown as "LT (Hari)". */
    eta?: string;
  }[];
};

/** Provider "Select Pricing Type ..." (OBSERVED 2026-12-16). */
const PRICING_TYPES = [
  { value: "KG", text: "Harga/Kg" },
  { value: "KOLI", text: "Harga/Koli" },
  { value: "TRUCKING", text: "Trucking" },
] as const;
type PricingType = "" | (typeof PRICING_TYPES)[number]["value"];

const field =
  "w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-base min-h-11 md:text-sm";
const readOnlyField = `${field} bg-muted`;
// Label column as wide as the provider's (about 170px).
const row = "grid gap-1 sm:grid-cols-[10.5rem_1fr] sm:items-center sm:gap-3";
// Two fields on one line: "No. Telp | DO / Reff", "Layanan | DOC / PAC", …
const pair =
  "grid gap-1 sm:grid-cols-[10.5rem_minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center sm:gap-3";
const label = "text-sm font-medium";

function Select({
  id,
  name,
  placeholder,
  options,
  required = false,
  value,
  disabled,
  onChange,
}: {
  id: string;
  name: string;
  placeholder: string;
  options: { value: string; text: string }[];
  required?: boolean;
  value?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
}) {
  return (
    <ComboSelect
      id={id}
      name={name}
      required={required}
      disabled={disabled}
      {...(value === undefined ? { defaultValue: "" } : { value })}
      className={field}
      onChange={(event) => onChange?.(event.target.value)}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.text}
        </option>
      ))}
    </ComboSelect>
  );
}

const asOptions = (list: Option[] | undefined) =>
  (list ?? []).map((o) => ({ value: String(o.id), text: o.name }));

/** A Rupiah box with the provider's "Rp" addon in front. */
function Rp({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-w-0">
      <span className="inline-flex min-h-11 items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-sm">
        Rp
      </span>
      <div className="min-w-0 flex-1 [&>input]:rounded-l-none">{children}</div>
    </div>
  );
}

const num = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const amount = (n: number) =>
  formatRupiah(round2(n).toFixed(2)).replace(/^Rp\s?/, "");
const DEFAULT_PPN = "11";
const emptyReceiver = { name: "", address: "", phone: "" };
const emptyPrice = {
  koli: "",
  volume: "",
  kilo: "",
  pricePerKg: "",
  minWeight: "",
  leadTime: "",
  otherFee: "",
  packingFee: "",
  pickupFee: "",
  discountPercent: "",
};

/**
 * Tambah Booking laid out like the provider's page (OBSERVED 2026-12-16):
 * same fields, order, labels and dropdown placeholders. The number is
 * automatic (B- + branch code + YYMM + running number) and read-only until
 * "Manual AWB" is pressed. Bookings stay separate from AWBs.
 */
export function BookingForm({
  options,
  defaultOrigin,
}: {
  options?: BookingFormOptions;
  /** Asal preselected (the user's branch) so the number shows at once. */
  defaultOrigin?: number;
} = {}) {
  const startOrigin = defaultOrigin ? String(defaultOrigin) : "";
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [manualNo, setManualNo] = useState(false);
  const [typedNo, setTypedNo] = useState("");
  const [route, setRoute] = useState({
    origin: startOrigin,
    destination: "",
    service: "",
  });
  const [pricingType, setPricingType] = useState<PricingType>("");
  const [price, setPrice] = useState(emptyPrice);
  const [receiver, setReceiver] = useState(emptyReceiver);
  const [newReceiver, setNewReceiver] = useState(false);
  const [consigneeId, setConsigneeId] = useState("");
  const [manualPrice, setManualPrice] = useState(false);
  const [ppnOn, setPpnOn] = useState(false);
  const [modeId, setModeId] = useState("");
  const mode = (options?.transportModes ?? []).find(
    (m) => String(m.id) === modeId,
  );
  const [version, setVersion] = useState(0);

  const suggested = options?.nextBooking?.[Number(route.origin)] ?? "";
  const couriers = (options?.couriers ?? []).filter(
    (c) => c.branchId === null || String(c.branchId) === route.origin,
  );
  const tariffs = options?.tariffs;
  const tariff = useMemo(() => findTariff(tariffs, route), [tariffs, route]);

  /** Harga Kg I, Min KG and LT (Hari) follow the route's tariff. */
  const applyTariff = (r: typeof route, type: PricingType) => {
    const found = findTariff(tariffs, r);
    setPrice((p) => ({
      ...p,
      minWeight: found?.minWeight ?? "",
      leadTime: found?.eta ?? "",
      // Harga/Kg is taken from the tariff only when priced per kilo; per
      // koli and trucking prices are typed.
      pricePerKg:
        found && (type === "" || type === "KG")
          ? found.pricePerKg
          : p.pricePerKg,
    }));
  };
  const pick = (key: keyof typeof route) => (value: string) => {
    const next = { ...route, [key]: value };
    setRoute(next);
    applyTariff(next, pricingType);
  };
  // Terberat from Dimensi (per-koli max), cleared by any manual change.
  const [dims, setDims] = useState("");
  const [dimensionRows, setDimensionRows] = useState("");
  const set =
    (key: keyof typeof emptyPrice) =>
    (event: { target: { value: string } }) => {
      if (key === "koli" || key === "kilo" || key === "volume") {
        setDims("");
        setDimensionRows("");
      }
      setPrice((p) => ({ ...p, [key]: event.target.value }));
    };
  const money = (key: keyof typeof emptyPrice) => (raw: string) =>
    set(key)({ target: { value: raw } });

  // Preview only; the server recalculates with exact decimals.
  const heaviest = num(dims) || Math.max(num(price.kilo), num(price.volume));
  const freight =
    pricingType === "TRUCKING"
      ? num(price.pricePerKg)
      : pricingType === "KOLI"
        ? num(price.pricePerKg) * num(price.koli)
        : Math.max(heaviest, num(price.minWeight)) * num(price.pricePerKg);
  const total = round2(
    freight +
      num(price.otherFee) +
      num(price.packingFee) +
      num(price.pickupFee),
  );
  const discount = round2((total * num(price.discountPercent)) / 100);
  const ppn = ppnOn ? round2(((total - discount) * num(DEFAULT_PPN)) / 100) : 0;
  const grand = round2(total - discount + ppn);
  const priceLabel =
    pricingType === "KOLI"
      ? "Harga/Koli"
      : pricingType === "TRUCKING"
        ? "Harga Trucking"
        : "Harga/Kg";

  function reset() {
    formRef.current?.reset();
    setManualNo(false);
    setTypedNo("");
    setRoute({ origin: startOrigin, destination: "", service: "" });
    setPricingType("");
    setPrice(emptyPrice);
    setDims("");
    setDimensionRows("");
    setReceiver(emptyReceiver);
    setNewReceiver(false);
    setConsigneeId("");
    setManualPrice(false);
    setPpnOn(false);
    setModeId("");
    setVersion((v) => v + 1);
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.delete("status");
    // Automatic number: the server assigns it under a lock, so two users
    // saving at once still get different numbers.
    const typed = String(formData.get("bookingNo") ?? "").trim();
    if (!manualNo || !typed) {
      formData.delete("bookingNo");
      formData.set("autoBookingNo", "true");
    }
    if (!manualPrice) formData.delete("biaya");
    else for (const key of ["pricePerKg", "minWeight"]) formData.delete(key);
    if (!ppnOn) formData.delete("ppnPercent");
    // Min KG counts only when priced per kilo.
    if (pricingType === "KOLI" || pricingType === "TRUCKING")
      formData.delete("minWeight");
    setErrorMessage(null);
    setSuccessMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    startTransition(async () => {
      try {
        const result = await createBookingAction(formData);
        if (result.ok) {
          setSuccessMessage(
            result.bookingNo
              ? `Booking ${result.bookingNo} berhasil disimpan.`
              : "Booking berhasil disimpan.",
          );
          reset();
          router.refresh();
          return;
        }
        setErrorMessage(
          result.error === "REQUIRED"
            ? `Wajib diisi: ${result.missing.join(", ")}.`
            : getErrorMessage(result.error),
        );
      } catch {
        setErrorMessage(
          "Koneksi ke server terputus. Periksa jaringan lalu coba simpan lagi.",
        );
      }
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="space-y-4 rounded-lg border bg-background"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <h2 className="text-base font-semibold">Tambah Booking</h2>
        <div className="flex gap-2">
          <button
            type="button"
            aria-pressed={manualNo}
            onClick={() => {
              setManualNo((v) => !v);
              setTypedNo("");
            }}
            className="min-h-11 rounded-md bg-blue-600 px-4 text-sm text-white"
          >
            {manualNo ? "Nomor Otomatis" : "Manual AWB"}
          </button>
          <Link
            href="/bookings"
            className="inline-flex min-h-11 items-center rounded-md bg-green-600 px-4 text-sm text-white"
          >
            Kembali
          </Link>
        </div>
      </div>
      {errorMessage && (
        <p
          role="alert"
          className="mx-4 rounded-md border border-destructive p-3 text-sm text-destructive"
        >
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <output className="mx-4 block rounded-md border border-primary p-3 text-sm text-primary">
          {successMessage}
        </output>
      )}
      <div className="grid gap-6 p-4 pt-0 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className={pair}>
            <label htmlFor="booking-bookingNo" className={label}>
              AWB No.
            </label>
            <input
              id="booking-bookingNo"
              name="bookingNo"
              maxLength={50}
              readOnly={!manualNo}
              required={manualNo}
              value={manualNo ? typedNo : suggested}
              onChange={(event) => setTypedNo(event.target.value)}
              placeholder={manualNo ? "Ketik nomor booking" : ""}
              className={manualNo ? field : readOnlyField}
            />
            <label htmlFor="booking-bookingDate" className={label}>
              Tanggal
            </label>
            <input
              key={`date-${version}`}
              id="booking-bookingDate"
              name="bookingDate"
              type="date"
              defaultValue={businessDateString()}
              className={field}
            />
          </div>
          <div className={row}>
            <span aria-hidden className="hidden sm:block" />
            <Select
              id="booking-pricingType"
              name="pricingType"
              placeholder="Select Pricing Type ..."
              options={PRICING_TYPES.map((t) => ({ ...t }))}
              value={pricingType}
              onChange={(value) => {
                const type = value as PricingType;
                setPricingType(type);
                applyTariff(route, type);
              }}
            />
          </div>
          <div className={row}>
            <label htmlFor="booking-courierId" className={label}>
              Pickup By
            </label>
            <Select
              key={`courier-${version}-${route.origin}`}
              id="booking-courierId"
              name="courierId"
              placeholder="Select Kurir ..."
              options={asOptions(couriers)}
            />
          </div>
          <DistrictPicker
            key={`pickup-${version}`}
            rowClassName={row}
            labelClassName={label}
          />
          <div className={row}>
            <label htmlFor="booking-branchId" className={label}>
              Asal
            </label>
            <Select
              id="booking-branchId"
              name="branchId"
              placeholder="Pilih Asal ..."
              required
              options={asOptions(options?.branches)}
              value={route.origin}
              onChange={pick("origin")}
            />
          </div>
          <div className={row}>
            <label htmlFor="booking-destinationBranchId" className={label}>
              Tujuan
            </label>
            <Select
              id="booking-destinationBranchId"
              name="destinationBranchId"
              placeholder="Pilih Tujuan ..."
              required
              options={asOptions(options?.destinations ?? options?.branches)}
              value={route.destination}
              onChange={pick("destination")}
            />
          </div>
          <CustomerPicker
            key={`customer-${version}`}
            placeholder="Pilih Customer ..."
            rowClassName={row}
            labelClassName={label}
          />
          <div className={row}>
            <label htmlFor="booking-marketingPersonId" className={label}>
              Marketing
            </label>
            <Select
              key={`marketing-${version}`}
              id="booking-marketingPersonId"
              name="marketingPersonId"
              placeholder="Select Marketing ..."
              options={asOptions(options?.marketing)}
            />
          </div>
          <div className={row}>
            <label htmlFor="booking-senderName" className={label}>
              Nama
            </label>
            <input
              id="booking-senderName"
              name="senderName"
              required
              placeholder="Nama Pengirim"
              maxLength={150}
              className={field}
            />
          </div>
          <div className={row}>
            <label htmlFor="booking-senderAddress" className={label}>
              Alamat
            </label>
            <textarea
              id="booking-senderAddress"
              name="senderAddress"
              required
              placeholder="Alamat Pengirim"
              maxLength={500}
              rows={3}
              className={field}
            />
          </div>
          <div className={pair}>
            <label htmlFor="booking-senderPhone" className={label}>
              No. Telp
            </label>
            <input
              id="booking-senderPhone"
              name="senderPhone"
              required
              placeholder="No. Telepon"
              maxLength={30}
              inputMode="tel"
              className={field}
            />
            <label htmlFor="booking-doNo" className={label}>
              DO / Reff
            </label>
            <input
              id="booking-doNo"
              name="doNo"
              placeholder="No. DO / Reff"
              maxLength={255}
              className={field}
            />
          </div>
          <div className={pair}>
            <label htmlFor="booking-deliveryServiceId" className={label}>
              Layanan
            </label>
            <Select
              id="booking-deliveryServiceId"
              name="deliveryServiceId"
              placeholder="Select Services ..."
              options={asOptions(options?.deliveryServices)}
              value={route.service}
              onChange={pick("service")}
            />
            <label htmlFor="booking-goodsTypeId" className={label}>
              DOC / PAC
            </label>
            <Select
              key={`goods-${version}`}
              id="booking-goodsTypeId"
              name="goodsTypeId"
              placeholder="Select Type Delivery ..."
              options={asOptions(options?.goodsTypes)}
            />
          </div>
          <div className={pair}>
            <label htmlFor="booking-transportModeId" className={label}>
              Via Moda
            </label>
            <Select
              key={`moda-${version}`}
              id="booking-transportModeId"
              name="transportModeId"
              placeholder="Select Moda ..."
              options={asOptions(options?.transportModes)}
              onChange={(value) => {
                setModeId(value);
                setDims("");
                setDimensionRows("");
              }}
            />
            <label htmlFor="booking-costTypeId" className={label}>
              Pembayaran
            </label>
            <Select
              key={`cost-${version}`}
              id="booking-costTypeId"
              name="costTypeId"
              placeholder="Select Billing Type ..."
              options={asOptions(options?.costTypes)}
            />
          </div>
          <div className={row}>
            <label htmlFor="booking-description" className={label}>
              Isi Barang
            </label>
            <input
              id="booking-description"
              name="description"
              maxLength={500}
              className={field}
            />
          </div>
          <div className={row}>
            <label htmlFor="booking-remarks" className={label}>
              Keterangan
            </label>
            <input
              id="booking-remarks"
              name="remarks"
              maxLength={500}
              className={field}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="min-w-0 space-y-1">
              <label htmlFor="booking-koli" className={label}>
                Koli
              </label>
              <input
                id="booking-koli"
                name="koli"
                type="number"
                required
                min="1"
                step="1"
                placeholder="0"
                value={price.koli}
                onChange={set("koli")}
                className={field}
              />
            </div>
            <div className="min-w-0 space-y-1">
              <span className={`${label} block`}>Detail</span>
              <DimensionDialog
                toggle
                koli={num(price.koli)}
                divider={modeDivider(mode?.divider)}
                modeName={mode?.name ?? null}
                onApply={(r) => {
                  setPrice((p) => ({
                    ...p,
                    volume: r.volume || p.volume,
                    kilo: r.kilo || p.kilo,
                    packingFee: r.packingFee || p.packingFee,
                  }));
                  setDims(r.chargeable);
                  setDimensionRows(JSON.stringify(r.rows));
                }}
                onManual={() => {
                  setDims("");
                  setDimensionRows("");
                }}
              />
              {dimensionRows && (
                <input
                  type="hidden"
                  name="dimensionRows"
                  value={dimensionRows}
                />
              )}
              {dims && (
                <input type="hidden" name="chargeableWeight" value={dims} />
              )}
            </div>
            {(
              [
                ["volume", "Volume", "0.001"],
                ["kilo", "Berat (Kg)", "0.01"],
              ] as const
            ).map(([key, text, step]) => (
              <div key={key} className="min-w-0 space-y-1">
                <label htmlFor={`booking-${key}`} className={label}>
                  {text}
                </label>
                <input
                  id={`booking-${key}`}
                  name={key}
                  type="number"
                  min="0"
                  step={step}
                  placeholder="0"
                  value={price[key]}
                  onChange={set(key)}
                  className={field}
                />
              </div>
            ))}
            <div className="min-w-0 space-y-1">
              <label htmlFor="booking-heaviest" className={label}>
                Terberat (Kg)
              </label>
              <input
                id="booking-heaviest"
                readOnly
                value={heaviest || ""}
                className={readOnlyField}
              />
            </div>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className={row}>
            <label htmlFor="booking-consigneeId" className={label}>
              Penerima
            </label>
            <div className="flex min-w-0 items-center gap-2">
              <div className="min-w-0 flex-1">
                <ComboSelect
                  key={`consignee-${version}-${newReceiver}`}
                  id="booking-consigneeId"
                  name="consigneeId"
                  value={newReceiver ? "" : consigneeId}
                  disabled={newReceiver}
                  className={field}
                  onChange={(event) => {
                    setConsigneeId(event.target.value);
                    const c = (options?.consignees ?? []).find(
                      (x) => String(x.id) === event.target.value,
                    );
                    setReceiver(
                      c
                        ? { name: c.name, address: c.address, phone: c.phone }
                        : emptyReceiver,
                    );
                  }}
                >
                  <option value="">Data Penerima pernah kirim</option>
                  {(options?.consignees ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </ComboSelect>
              </div>
              <input
                type="checkbox"
                aria-label="Isi penerima baru"
                title="Isi penerima baru"
                checked={newReceiver}
                onChange={(event) => {
                  setNewReceiver(event.target.checked);
                  if (event.target.checked) {
                    setConsigneeId("");
                    setReceiver(emptyReceiver);
                  }
                }}
                className="size-5"
              />
            </div>
          </div>
          <div className={row}>
            <label htmlFor="booking-receiverName" className={label}>
              Nama
            </label>
            <input
              id="booking-receiverName"
              name="receiverName"
              placeholder="Nama Penerima"
              maxLength={150}
              value={receiver.name}
              onChange={(e) =>
                setReceiver((r) => ({ ...r, name: e.target.value }))
              }
              className={field}
            />
          </div>
          <div className={row}>
            <label htmlFor="booking-receiverAddress" className={label}>
              Alamat Penerima
            </label>
            <textarea
              id="booking-receiverAddress"
              name="receiverAddress"
              placeholder="Alamat Penerima"
              maxLength={500}
              rows={3}
              value={receiver.address}
              onChange={(e) =>
                setReceiver((r) => ({ ...r, address: e.target.value }))
              }
              className={field}
            />
          </div>
          <div className={row}>
            <label htmlFor="booking-receiverPhone" className={label}>
              No. Telp
            </label>
            <input
              id="booking-receiverPhone"
              name="receiverPhone"
              placeholder="No. Telepon"
              maxLength={30}
              inputMode="tel"
              value={receiver.phone}
              onChange={(e) =>
                setReceiver((r) => ({ ...r, phone: e.target.value }))
              }
              className={field}
            />
          </div>
          <div className={row}>
            <label htmlFor="booking-awbReturn" className={label}>
              AWB Kembali?
            </label>
            <select
              key={`awb-return-${version}`}
              id="booking-awbReturn"
              name="awbReturn"
              defaultValue="N"
              className={field}
            >
              <option value="N">N</option>
              <option value="Y">Y</option>
            </select>
          </div>
          <div className="grid gap-1 sm:grid-cols-[10.5rem_minmax(0,1fr)_auto_5rem_auto_5rem] sm:items-center sm:gap-3">
            <span className={label}>Harga Kg I</span>
            <Rp>
              <input
                readOnly
                aria-label="Harga Kg I dari tarif"
                value={tariff ? amount(Number(tariff.pricePerKg)) : ""}
                className={readOnlyField}
              />
            </Rp>
            <label htmlFor="booking-minWeight" className={label}>
              Min KG
            </label>
            <input
              id="booking-minWeight"
              name="minWeight"
              readOnly
              value={price.minWeight}
              className={readOnlyField}
            />
            <label htmlFor="booking-leadTime" className={label}>
              LT (Hari)
            </label>
            <input
              id="booking-leadTime"
              name="leadTime"
              readOnly
              value={price.leadTime}
              className={readOnlyField}
            />
          </div>
          <div className={pair}>
            <label htmlFor="booking-pricePerKg" className={label}>
              {priceLabel}
            </label>
            <Rp>
              <MoneyInput
                id="booking-pricePerKg"
                name="pricePerKg"
                value={price.pricePerKg}
                onValueChange={money("pricePerKg")}
                disabled={manualPrice}
                className={field}
              />
            </Rp>
            <label htmlFor="booking-insured" className={label}>
              Asuransi
            </label>
            <select
              key={`insured-${version}`}
              id="booking-insured"
              name="insured"
              defaultValue="N"
              className={field}
            >
              <option value="N">N</option>
              <option value="Y">Y</option>
            </select>
          </div>
          {(
            [
              ["otherFee", "Biaya Lain"],
              ["packingFee", "Biaya Packing"],
              ["pickupFee", "Biaya Pickup"],
            ] as const
          ).map(([key, text]) => (
            <div key={key} className={row}>
              <label htmlFor={`booking-${key}`} className={label}>
                {text}
              </label>
              <Rp>
                <MoneyInput
                  id={`booking-${key}`}
                  name={key}
                  value={price[key]}
                  onValueChange={money(key)}
                  disabled={manualPrice}
                  className={field}
                />
              </Rp>
            </div>
          ))}
          <div className={row}>
            <span className={label}>Total Biaya</span>
            <Rp>
              <input
                readOnly
                aria-label="Total Biaya"
                value={manualPrice ? "" : amount(total)}
                className={readOnlyField}
              />
            </Rp>
          </div>
          <div className={pair}>
            <label htmlFor="booking-discountPercent" className={label}>
              Discount(%)
            </label>
            <input
              id="booking-discountPercent"
              name="discountPercent"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={price.discountPercent}
              onChange={set("discountPercent")}
              disabled={manualPrice}
              className={field}
            />
            <span className={label}>PPN(%)</span>
            <div className="flex min-w-0 items-center gap-2">
              <input
                type="checkbox"
                aria-label="Kenakan PPN"
                checked={ppnOn}
                onChange={(e) => setPpnOn(e.target.checked)}
                disabled={manualPrice}
                className="size-5"
              />
              <input
                aria-label="PPN persen"
                name="ppnPercent"
                readOnly
                value={ppnOn ? DEFAULT_PPN : ""}
                className={readOnlyField}
              />
            </div>
          </div>
          <div className={row}>
            <label htmlFor="booking-biaya" className={label}>
              Grand Total
            </label>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <Rp>
                {manualPrice ? (
                  <MoneyInput
                    id="booking-biaya"
                    name="biaya"
                    required
                    className={field}
                  />
                ) : (
                  <input
                    id="booking-biaya"
                    readOnly
                    value={amount(grand)}
                    className={readOnlyField}
                  />
                )}
              </Rp>
              <button
                type="button"
                onClick={() => setManualPrice((v) => !v)}
                className="min-h-11 rounded-md bg-destructive px-3 text-sm text-white"
              >
                {manualPrice ? "Hitung Otomatis" : "Ganti Harga"}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="min-h-11 w-full rounded-md bg-blue-600 px-4 text-white"
          >
            {isPending ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </div>
    </form>
  );
}

function findTariff(
  tariffs: BookingFormOptions["tariffs"],
  r: { origin: string; destination: string; service: string },
) {
  const o = Number(r.origin);
  const d = Number(r.destination);
  if (!o || !d) return null;
  const onRoute = (tariffs ?? []).filter(
    (t) => t.originBranchId === o && t.destinationBranchId === d,
  );
  return (
    onRoute.find((t) => t.deliveryServiceId === Number(r.service)) ??
    onRoute.find((t) => t.deliveryServiceId === null) ??
    null
  );
}

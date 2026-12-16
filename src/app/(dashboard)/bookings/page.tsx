import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { InfoTip } from "@/components/patterns/info-tip";
import { PageTabs } from "@/components/patterns/page-tabs";
import { SelectAllCheckbox } from "@/components/patterns/select-all";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BookingRowActions } from "@/features/bookings/components/booking-row-actions";
import { BookingSearch } from "@/features/bookings/components/booking-search";
import {
  BOOKING_STATUS,
  RECEIVABLE_BOOKING_STATUSES,
} from "@/features/bookings/server/pickup";
import {
  bookingCourierOptions,
  listBookings,
} from "@/features/bookings/server/queries";
import { permits } from "@/features/identity/permissions";
import { currentIdentity } from "@/features/identity/server/context";
import { InboundBookings } from "@/features/modul/components/inbound-bookings";
import { one } from "@/features/modul/components/page-bits";
import { requirePagePermission } from "@/lib/auth/page-access";
import { businessDateString } from "@/lib/date/business-date";
import { formatRupiah } from "@/lib/format/rupiah";

/** 2026-12-16 → 16-12-2026, the provider's list date. */
const dmy = (ymd: string) => ymd.split("-").reverse().join("-");

export const metadata: Metadata = { title: "Kelola Booking" };

// Session- and query-dependent page; blocking render.
export const instant = false;

const tabs = [
  { key: "booking", label: "Booking", href: "/bookings" },
  { key: "inbound", label: "Inbound Booking", href: "/bookings?tab=inbound" },
];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePagePermission("view", "booking");
  const query = await searchParams;
  if (one(query.tab) === "inbound") {
    const current = await currentIdentity();
    if (!current) redirect("/login");
    return (
      <div className="min-w-0 space-y-5">
        <PageTabs label="Jenis booking" tabs={tabs} active="inbound" />
        <InboundBookings
          actor={current.actor}
          values={{
            search: one(query.search),
            from: one(query.from),
            to: one(query.to),
          }}
        />
      </div>
    );
  }
  const current = await currentIdentity();
  if (!current) redirect("/login");
  const canApprove = permits(current.actor, "approve", "booking");
  // Provider "Select Searching": Booking No. or Periode Date.
  const by = ["booking", "date"].includes(one(query.by) ?? "")
    ? (one(query.by) as string)
    : one(query.q)
      ? "booking"
      : "";
  const search = by === "booking" ? (one(query.q) ?? "").slice(0, 60) : "";
  const from = by === "date" ? (one(query.from) ?? "") : "";
  const to = by === "date" ? (one(query.to) ?? "") : "";
  const [list, couriers] = await Promise.all([
    listBookings({
      search,
      from,
      to,
      page: Number(one(query.page)) || 1,
    }),
    canApprove ? bookingCourierOptions(current.actor) : Promise.resolve([]),
  ]);
  const bookings = list.rows;
  const link = (p: number) => {
    const q = new URLSearchParams();
    if (by) q.set("by", by);
    if (search) q.set("q", search);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    q.set("page", String(p));
    return `/bookings?${q}`;
  };
  const tone: Record<string, string> = {
    [BOOKING_STATUS.WAITING]: "border-muted-foreground/40",
    [BOOKING_STATUS.PROGRESS]: "border-primary",
    [BOOKING_STATUS.SUCCESS]: "border-primary bg-primary/10",
    [BOOKING_STATUS.MISS]: "border-destructive/60",
    [BOOKING_STATUS.WAREHOUSE]:
      "border-primary bg-primary text-primary-foreground",
    [BOOKING_STATUS.CANCEL]: "border-destructive text-destructive",
  };

  return (
    <div className="min-w-0 space-y-5">
      <PageTabs label="Jenis booking" tabs={tabs} active="booking" />
      <header className="flex items-center gap-1">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          Kelola Booking
        </h1>
        <InfoTip text="Booking adalah pesanan jemput dan berdiri sendiri (tidak tertaut ke AWB). Alur: WAITING TO PICKUP → ✔ (kolom Pickup) tugaskan kurir → kurir scan barcode booking (Konfirmasi Jemput) → PROGRESS PICKUP → kurir mencatat hasil: SUCCESS PICKUP (barang terambil) atau MISS PICKUP (wajib catatan; admin bisa ✔ tugaskan ulang kurir, booking kembali WAITING TO PICKUP); atau ✖ (kolom Disapprove) batalkan → CANCEL PICKUP. Saat barang sampai di gudang cabang (setelah SUCCESS PICKUP, atau langsung dari WAITING TO PICKUP bila pengirim mengantar sendiri), tekan Gudang → RECEIVE AT WAREHOUSE. AWB dibuat terpisah setelah barang tiba." />
      </header>
      <section className="rounded-lg border bg-background p-3">
        <BookingSearch
          by={by}
          q={search}
          from={from}
          to={to}
          canCreate={permits(current.actor, "create", "booking")}
        />
      </section>
      {/* Print selection form; row checkboxes join it with form="booking-print". */}
      <form
        id="booking-print"
        action="/print/bookings"
        method="get"
        target="_blank"
        rel="noopener"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background p-3"
      >
        <SelectAllCheckbox name="ids" />
        <Button type="submit" className="min-h-11">
          Print terpilih (barcode)
        </Button>
      </form>
      <section
        aria-label="Daftar booking"
        className="min-w-0 rounded-lg border bg-background"
      >
        <p className="border-b p-3 text-sm text-muted-foreground">
          {list.total.toLocaleString("id-ID")} booking · halaman {list.page}{" "}
          dari {list.pages}
        </p>
        <div className="overflow-x-auto">
          <Table className="min-w-[88rem]">
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Pickup</TableHead>
                <TableHead>Disapprove</TableHead>
                <TableHead>Booking No.</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Asal</TableHead>
                <TableHead>Tujuan</TableHead>
                <TableHead>Pengirim</TableHead>
                <TableHead>Penerima</TableHead>
                <TableHead className="text-right">Koli</TableHead>
                <TableHead className="text-right">Kilo</TableHead>
                <TableHead className="text-right">Volume</TableHead>
                <TableHead className="text-right">Goods Value</TableHead>
                <TableHead className="text-right">Persentase(%)</TableHead>
                <TableHead className="text-right">Fee COD</TableHead>
                <TableHead className="text-right">Tarif(Rp.)</TableHead>
                <TableHead>Dibuat Oleh</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={18}
                    className="p-4 text-center text-muted-foreground"
                  >
                    {search || from || to
                      ? "Tidak ada booking untuk pencarian ini."
                      : "Belum ada booking."}
                  </TableCell>
                </TableRow>
              ) : (
                bookings.map((b) => {
                  const waiting =
                    b.status === BOOKING_STATUS.WAITING ||
                    b.status === BOOKING_STATUS.MISS;
                  const receivable = RECEIVABLE_BOOKING_STATUSES.includes(
                    b.status,
                  );
                  const branchCouriers = couriers.filter(
                    (c) => c.branchId === null || c.branchId === b.branchId,
                  );
                  return (
                    <TableRow key={b.id} className="align-top">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            name="ids"
                            value={b.id}
                            form="booking-print"
                            aria-label={`Pilih booking ${b.bookingNo ?? b.id}`}
                            className="size-4"
                          />
                          <a
                            href={`/print/bookings?ids=${b.id}`}
                            target="_blank"
                            rel="noopener"
                            className="inline-flex min-h-11 items-center rounded-md bg-green-600 px-3 text-sm text-white"
                          >
                            Print
                          </a>
                        </div>
                      </TableCell>
                      <TableCell>
                        {b.courier?.name && (
                          <span className="block whitespace-nowrap text-xs">
                            {b.courier.name}
                          </span>
                        )}
                        {(waiting || receivable) && canApprove && (
                          <BookingRowActions
                            show={["assign", "receive"]}
                            canAssign={waiting}
                            canReceive={receivable}
                            bookingId={b.id}
                            bookingNo={b.bookingNo ?? `#${b.id}`}
                            courierId={b.courierId}
                            couriers={branchCouriers.map(({ id, name }) => ({
                              id,
                              name,
                            }))}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {waiting && canApprove && (
                          <BookingRowActions
                            show={["cancel"]}
                            canAssign
                            bookingId={b.id}
                            bookingNo={b.bookingNo ?? `#${b.id}`}
                            courierId={b.courierId}
                            couriers={[]}
                          />
                        )}
                      </TableCell>
                      <TableCell className="font-mono">
                        {b.bookingNo || "-"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {dmy(businessDateString(b.bookingDate))}
                      </TableCell>
                      <TableCell>{b.branch?.name ?? ""}</TableCell>
                      <TableCell>{b.destination ?? ""}</TableCell>
                      <TableCell>{b.senderName ?? ""}</TableCell>
                      <TableCell>{b.receiverName ?? ""}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {b.koli ?? 0}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {Number(b.kilo ?? 0).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {Number(b.volume ?? 0)}
                      </TableCell>
                      {/* Bookings carry no Nilai Barang or COD (the provider
                          form has neither), so these read 0 as there. */}
                      <TableCell className="text-right tabular-nums">
                        0
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        0.0
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        0
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatRupiah(b.biaya, { prefix: false })}
                      </TableCell>
                      <TableCell>{b.createdBy?.name ?? ""}</TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-xs whitespace-nowrap ${tone[b.status] ?? ""}`}
                        >
                          {b.status}
                        </span>
                        {(b.cancelReason || b.pickupNote) && (
                          <span className="block max-w-48 whitespace-normal text-xs text-muted-foreground">
                            {b.cancelReason ?? b.pickupNote}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
        {list.pages > 1 && (
          <nav
            aria-label="Halaman"
            className="flex items-center justify-end gap-2 border-t p-3"
          >
            {list.page > 1 && (
              <Button asChild variant="outline" className="min-h-11">
                <Link href={link(list.page - 1)}>Sebelumnya</Link>
              </Button>
            )}
            {list.page < list.pages && (
              <Button asChild variant="outline" className="min-h-11">
                <Link href={link(list.page + 1)}>Berikutnya</Link>
              </Button>
            )}
          </nav>
        )}
      </section>
    </div>
  );
}

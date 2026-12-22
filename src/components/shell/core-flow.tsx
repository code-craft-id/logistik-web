// Nomor langkah alur harian (permintaan pengguna 2026-12-22, menggantikan
// tanda "~" dari 2026-12-16): kotak kecil berisi nomor urut di sisi paling
// kanan item menu, mengikuti urutan kerja sehari-hari dari pesanan jemput
// sampai tagihan. Hanya tampilan; tidak memberi hak akses apa pun dan tidak
// mengubah urutan menu, yang tetap mengikuti web asli.
export const CORE_FLOW_STEPS: ReadonlyMap<string, number> = new Map([
  ["/bookings", 1], // Booking: pesanan jemput, kurir menjemput, Gudang
  ["/transactions", 2], // AWB: entry atau import, cetak resi dan label koli
  ["/manifest", 3], // Manifest: muat, berangkat, tiba, scan inbound
  ["/delivery-sheets", 4], // Kurir Kota & Print DRS: antar ke penerima
  ["/customer-service/status-pengantaran", 5], // Status Pengantaran: pantau
  ["/pod-returns", 6], // POD Kembali & Approval: bukti kembali ke asal
  ["/cod", 7], // COD: terima kas COD untuk AWB Delivered
  ["/finance/invoices", 8], // Invoice: tagihan customer
]);

/** Menu hrefs that carry a daily-flow step number. */
export const CORE_FLOW_HREFS: ReadonlySet<string> = new Set(
  CORE_FLOW_STEPS.keys(),
);

export const coreFlowStep = (href?: string): number | undefined =>
  href === undefined ? undefined : CORE_FLOW_STEPS.get(href);

export const isCoreFlowHref = (href?: string): boolean =>
  coreFlowStep(href) !== undefined;

/** The step number box for a menu href; nothing when it is not a core menu. */
export function CoreFlowMark({ href }: { href?: string }) {
  const step = coreFlowStep(href);
  if (step === undefined) return null;
  return (
    <span
      title={`Langkah ${step} alur harian`}
      className="ml-auto inline-flex size-5 shrink-0 items-center justify-center rounded border border-border/60 text-xs leading-none tabular-nums text-muted-foreground/70"
    >
      <span aria-hidden="true">{step}</span>
      <span className="sr-only">(langkah {step} alur harian)</span>
    </span>
  );
}

// Penanda "menu inti" alur harian (permintaan pengguna 2026-12-16): kotak kecil
// berisi "~" di sisi paling kanan item menu. Hanya tampilan; tidak memberi hak
// akses apa pun dan tidak mengubah urutan menu.
export const CORE_FLOW_HREFS: ReadonlySet<string> = new Set([
  "/bookings",
  "/transactions",
  "/manifest",
  "/delivery-sheets",
  "/customer-service/status-pengantaran",
  "/pod-returns",
  "/cod",
  "/finance/invoices",
]);

export const isCoreFlowHref = (href?: string): boolean =>
  href !== undefined && CORE_FLOW_HREFS.has(href);

export function CoreFlowMark() {
  return (
    <span
      title="Menu inti alur harian"
      className="ml-auto inline-flex size-5 shrink-0 items-center justify-center rounded border border-border/60 text-xs leading-none text-muted-foreground/70"
    >
      <span aria-hidden="true">~</span>
      <span className="sr-only">(menu inti)</span>
    </span>
  );
}

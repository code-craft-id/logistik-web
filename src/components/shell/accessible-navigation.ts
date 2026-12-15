import {
  type AccessActor,
  activeActor,
  isAdministrator,
  permits,
} from "@/features/identity/permissions";
import {
  isNavigationSection,
  type NavigationGroup,
  type NavigationLeaf,
  type NavigationSection,
  navigationEntries,
  primaryNavigation,
} from "./navigation";

// A route enters this inventory only when its workflow is implemented.
const routeResources: Record<string, readonly string[]> = {
  "/finance/invoices": ["invoice"],
  "/finance/accounting": [
    "finance_account",
    "journal",
    "finance_cost",
    "finance_period",
    "financial_report",
  ],
  "/akunting/data-akun": ["finance_account"],
  "/finance/accounting/journals": ["journal"],
  "/akunting/biaya-aktual": ["finance_cost"],
  "/akunting/cover": ["finance_period"],
  "/akunting/arus-kas": ["financial_report"],
  "/dashboard": ["dashboard_report"],
  "/transactions": ["transaction"],
  "/transactions/new": ["transaction"],
  "/transactions/lookup": ["transaction"],
  "/transactions/void": ["transaction"],
  "/transactions/history": ["transaction"],
  "/transactions/deleted": ["transaction"],
  "/marketing/revenue": ["customer"],
  "/marketing/tarif": ["customer"],
  "/bookings": ["booking"],
  "/transactions/approvals": ["awb_change"],
  "/transactions/scan": ["awb_scan"],
  "/customer-service/cek-ongkir": ["tariff"],
  "/customer-service/status-pengantaran": ["transaction"],
  "/branch-reports/rekap-transaksi": ["transaction_report"],
  "/branch-reports/rekap-transaksi-harian": ["transaction_report"],
  "/report-customer": ["transaction_report"],
  "/cod": ["payment"],
  "/branch-reports/report-cod": ["payment"],
  "/financial-reports/profit": ["debt_payment"],
  "/agent-awb": ["transaction"],
  "/agent-deposit": ["agent"],
  "/agent-reports": ["transaction"],
  "/share-truck": ["share_truck"],
  "/share-truck/orders": ["share_truck"],
  "/share-truck/status": ["share_truck"],
  "/share-truck/invoices": ["share_truck"],
  "/share-truck/ready": ["share_truck"],
  "/financial-reports/aging": ["invoice"],
  "/financial-reports/ap-aging": ["debt_payment"],
  "/akunting/rugi-laba": ["financial_report"],
  // Akunting following the sandbox (2026-11-24).
  "/akunting/assets": ["finance_account"],
  "/akunting/general-ledger": ["finance_account"],
  "/akunting/kategori-akun": ["finance_account"],
  "/akunting/kategori-rugi-laba": ["finance_account"],
  "/akunting/master-cashflow": ["finance_account"],
  "/akunting/master-rugi-laba": ["finance_account"],
  "/akunting/cost-centre": ["finance_account"],
  "/akunting/kategori-assets": ["finance_account"],
  "/akunting/buku-bank": ["financial_report"],
  "/akunting/kasir-penerimaan": ["journal"],
  "/akunting/kasir-penerimaan-invoice": ["journal", "invoice"],
  "/akunting/kasir-pembayaran": ["journal"],
  "/akunting/kasir-pembayaran-vendor": ["journal"],
  "/akunting/bukti-jurnal-umum": ["journal"],
  "/akunting/rekonsiliasi-bank": ["journal"],
  "/akunting/posting": ["journal"],
  "/akunting/memorial": ["journal"],
  "/akunting/penyesuaian-penjualan": ["journal"],
  "/akunting/neraca": ["financial_report"],
  "/akunting/buku-besar": ["financial_report"],
  "/akunting/neraca-saldo": ["financial_report"],
  "/pod-returns": ["pod_return"],
  "/finance/debt-payments": ["debt_payment"],
  "/manifest": ["manifest"],
  "/marketing": ["customer", "consignee"],
  "/branch-reports/awb": ["transaction_report"],
  "/customer-reports/all-status": ["transaction_report"],
  "/customer-reports/shipments": ["transaction_report"],
  "/customer-reports/pod": ["transaction_report"],
  "/branch-reports/customer-monthly-summary": ["transaction_report"],
  "/branch-reports/daily-turnover-summary": ["transaction_report"],
  "/branch-reports/inbound-transaction-details": ["transaction_report"],
  "/branch-reports/manifest-vendor": ["manifest_report"],
  "/branch-reports/gross-profit": ["financial_report"],
  "/branch-reports/rekap-gross-profit": ["financial_report"],
  "/courier-reports": ["delivery_report"],
  "/financial-reports": ["invoice"],
  "/branch-reports/manifest-outbound": ["manifest_report"],
  "/branch-reports/delivery": ["delivery_report"],
  "/branch-reports/transaction-details": ["transaction_report"],
  "/ticketting": ["ticket"],
  "/delivery-sheets": ["delivery"],
  "/vendor-processes": ["vendor_process"],
  "/branch-reports/rekap-manifest": ["manifest_report"],
  "/courier-reports/detail": ["delivery_report"],
  "/group-user": ["user_group"],
  "/user-management": ["user"],
  "/hak-akses-menu": ["permission"],
  "/daftar-menu": ["permission"],
  "/office/branches": ["branch"],
  "/office/offices": ["office"],
  "/office/agents": ["agent"],
  "/office/company": [
    "company",
    "company_invoice",
    "company_bank",
    "company_wallet",
    "whatsapp_configuration",
  ],
  "/logistics/areas": [
    "province",
    "regency",
    "district",
    "village",
    "postal_code",
  ],
  "/logistics/division": ["marketing_person", "driver", "courier"],
  "/logistics/services": [
    "transport_mode",
    "service_category",
    "delivery_service",
    "goods_type",
    "cost_type",
    "term",
  ],
  "/logistics/vehicles": ["vehicle_type", "vehicle", "trucking_type"],
  "/vendor/services": ["vendor_service"],
  "/vendor": ["vendor", "vendor_tax", "vendor_service"],
  "/shipment-status": ["shipment_status"],
};

/** Whether the actor may view the page behind a menu href. */
export function canViewPath(actor: AccessActor | null, href: string) {
  return !!routeResources[href.split("?")[0]]?.some(
    (resource) =>
      permits(actor, "view", resource) &&
      (resource !== "vendor_tax" || isAdministrator(actor)),
  );
}

const officeEntries: readonly NavigationLeaf[] = [
  { label: "Perusahaan", providerLabel: "Perusahaan", href: "/office/company" },
  {
    label: "Kantor Cabang",
    providerLabel: "Kantor Cabang",
    href: "/office/branches",
  },
  { label: "Kantor", providerLabel: "Kantor", href: "/office/offices" },
  { label: "Agen", providerLabel: "Agen", href: "/office/agents" },
];
const groupEntries = (group: NavigationGroup) =>
  group.href === "/office" ? officeEntries : navigationEntries(group);

/** Stable key of a sidebar node: its labels from the top group down. */
export const menuKey = (...labels: string[]) => labels.join(" / ");
/** Keys that must stay visible so the Page screen can always be reached. */
export const lockedMenuKeys = new Set([
  menuKey("Dashboard"),
  menuKey("Sistem Setting"),
  menuKey("Sistem Setting", "Page"),
]);

/** Every sidebar node with its key, for the Page (Tampil) screen. */
export function menuInventory() {
  return primaryNavigation.flatMap((group) => [
    { key: menuKey(group.label), label: group.label, parent: "", depth: 0 },
    ...groupEntries(group).flatMap((entry) => [
      {
        key: menuKey(group.label, entry.label),
        label: entry.label,
        parent: group.label,
        depth: 1,
      },
      ...(isNavigationSection(entry)
        ? entry.items.map((item) => ({
            key: menuKey(group.label, entry.label, item.label),
            label: item.label,
            parent: entry.label,
            depth: 2,
          }))
        : []),
    ]),
  ]);
}

/**
 * Sidebar for one actor. `hidden` holds menu keys set to Tampil=N; a hidden
 * parent hides its children. Hiding is presentation only, never authorization.
 */
export function accessibleNavigation(
  actor: AccessActor | null,
  hidden: ReadonlySet<string> = new Set(),
): NavigationGroup[] {
  const showInventory = isAdministrator(actor);
  const allowed = (href?: string) => !!href && canViewPath(actor, href);
  const shown = (...labels: string[]) => !hidden.has(menuKey(...labels));
  const visibleLeaf = (item: NavigationLeaf): NavigationLeaf => {
    const { href, ...presentation } = item;
    return allowed(href) ? item : presentation;
  };
  // Supplementary preview groups (More) are never shown to signed-in users.
  return primaryNavigation.flatMap<NavigationGroup>((group) => {
    if (!shown(group.label)) return [];
    const visibleEntries = groupEntries(group).flatMap<
      NavigationLeaf | NavigationSection
    >((entry) => {
      if (!shown(group.label, entry.label)) return [];
      if (!isNavigationSection(entry)) return [entry];
      const items = entry.items.filter((item) =>
        shown(group.label, entry.label, item.label),
      );
      return items.length ? [{ ...entry, items }] : [];
    });
    if (group.href === "/office") {
      const entries = (visibleEntries as NavigationLeaf[]).filter((item) =>
        allowed(item.href),
      );
      return entries.length
        ? [{ label: group.label, providerLabel: group.providerLabel, entries }]
        : [];
    }
    // Dashboard is everyone's landing page (with or without its statistics).
    if (group.href === "/dashboard") return activeActor(actor) ? [group] : [];
    if (group.href)
      return allowed(group.href)
        ? [group]
        : showInventory
          ? [visibleLeaf(group)]
          : [];
    if (showInventory)
      return [
        {
          ...group,
          sections: undefined,
          entries: visibleEntries.map((entry) =>
            isNavigationSection(entry)
              ? { ...entry, items: entry.items.map(visibleLeaf) }
              : visibleLeaf(entry),
          ),
        },
      ];
    const entries = visibleEntries.flatMap<NavigationLeaf | NavigationSection>(
      (entry) => {
        if (!isNavigationSection(entry))
          return allowed(entry.href) ? [entry] : [];
        const items = entry.items.filter((item) => allowed(item.href));
        return items.length ? [{ ...entry, items }] : [];
      },
    );
    return entries.length ? [{ ...group, sections: undefined, entries }] : [];
  });
}

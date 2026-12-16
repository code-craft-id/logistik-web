import { describe, expect, it } from "vitest";
import {
  accessibleNavigation,
  lockedMenuKeys,
  menuInventory,
  menuKey,
} from "../../src/components/shell/accessible-navigation";
import { navigationDestinations } from "../../src/components/shell/navigation";
import type { AccessActor } from "../../src/features/identity/permissions";

const admin: AccessActor = {
  id: 1,
  status: "ACTIVE",
  branchIds: [],
  group: {
    id: 1,
    name: "FAKE",
    status: "ACTIVE",
    deletedAt: null,
    permissions: [{ resource: "system_admin", action: "manage" }],
  },
};
const hrefs = (hidden: string[]) =>
  navigationDestinations(accessibleNavigation(admin, new Set(hidden))).map(
    ({ item }) => item.href,
  );

describe("menu visibility (provider Page Tampil)", () => {
  it("hides a whole group, a section, or one leaf", () => {
    expect(hrefs([])).toContain("/akunting/neraca");
    expect(hrefs(["Akunting"])).not.toContain("/akunting/neraca");
    expect(hrefs(["Modul / Transaksi Agent"])).not.toContain("/agent-deposit");
    const leaf = hrefs(["Laporan / Laporan Keuangan / Laporan Keuntungan"]);
    expect(leaf).not.toContain("/financial-reports/profit");
    expect(leaf).toContain("/financial-reports/aging");
    expect(hrefs(["Kantor / Agen"])).not.toContain("/office/agents");
    expect(hrefs(["Kantor / Agen"])).toContain("/office/company");
  });
  it("lists every default-hidden key and the Page menu in the inventory", () => {
    const keys = new Set(menuInventory().map((item) => item.key));
    for (const key of [
      "Kantor / Kantor",
      "Kantor / Agen",
      "Modul / Layanan Pelanggan / Transaksi / COD (Cod List, Kas Terima)",
      "Modul / Transaksi Agent",
      "Akunting",
      "Laporan / Laporan Cabang / Report Cod",
      "Laporan / Laporan Agen",
      "Laporan / Laporan Keuangan / Laporan Keuntungan",
      "Laporan / Laporan Keuangan / Umur Piutang per Customer",
      menuKey("Sistem Setting", "Page"),
    ])
      expect(keys).toContain(key);
    for (const key of lockedMenuKeys) expect(keys).toContain(key);
    expect(hrefs([])).toContain("/daftar-menu");
  });
});

import { accessibleNavigation } from "@/components/shell/accessible-navigation";
import { navigationDestinations } from "@/components/shell/navigation";
import type { AccessActor } from "@/features/identity/permissions";
import { hiddenMenuKeys } from "@/features/identity/server/menu-visibility";
import { DashboardQuickActions } from "@/features/reports/operational/components/dashboard-quick-actions";

/**
 * Dashboard for users without dashboard_report.view (for example a courier):
 * no statistics, only shortcuts to the pages their group may open, taken
 * from the same filtered menu as the header.
 */
export async function BasicDashboard({ actor }: { actor: AccessActor }) {
  const seen = new Set<string>();
  const actions = navigationDestinations(
    accessibleNavigation(actor, await hiddenMenuKeys()),
  ).flatMap(({ item }) => {
    if (!item.href || item.href === "/dashboard" || seen.has(item.href))
      return [];
    seen.add(item.href);
    return [{ label: item.label, href: item.href }];
  });
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Menu yang bisa Anda buka sesuai hak akses grup. Ringkasan angka cabang
          tampil untuk grup yang punya hak Dashboard.
        </p>
      </header>
      {actions.length ? (
        <DashboardQuickActions actions={actions} />
      ) : (
        <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground sm:p-6">
          Grup Anda belum punya hak membuka menu apa pun. Hubungi admin untuk
          mengatur Hak Akses Menu.
        </p>
      )}
    </div>
  );
}

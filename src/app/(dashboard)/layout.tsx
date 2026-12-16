import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { LoadingState } from "@/components/patterns/content-state";
import { accessibleNavigation } from "@/components/shell/accessible-navigation";
import { AppShell } from "@/components/shell/app-shell";
import { HelpChat } from "@/features/help/components/help-chat";
import { WorkspaceAccount } from "@/features/identity/components/workspace-account";
import { currentIdentity } from "@/features/identity/server/context";
import { hiddenMenuKeys } from "@/features/identity/server/menu-visibility";
import { NotificationBell } from "@/features/modul/components/notification-bell";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <AppShell groups={[]}>
          <LoadingState label="Memuat menu…" />
        </AppShell>
      }
    >
      <AuthorizedShell>{children}</AuthorizedShell>
    </Suspense>
  );
}
async function AuthorizedShell({ children }: { children: ReactNode }) {
  const current = await currentIdentity();
  // The proxy only checks cookie presence; a revoked or expired session lands here.
  if (!current) redirect("/login");
  return (
    <>
      <AppShell
        groups={accessibleNavigation(current.actor, await hiddenMenuKeys())}
        headerActions={<NotificationBell key="notifications" />}
        accountContent={
          <Suspense
            fallback={
              <output className="px-3 py-2 text-sm text-muted-foreground">
                Memuat akun...
              </output>
            }
          >
            <WorkspaceAccount />
          </Suspense>
        }
      >
        {children}
      </AppShell>
      <HelpChat />
    </>
  );
}

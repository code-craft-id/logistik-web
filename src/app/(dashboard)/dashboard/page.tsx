import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingState } from "@/components/patterns/content-state";
import { BasicDashboard } from "@/features/dashboard/components/basic-dashboard";
import { isHelpAiOwner } from "@/features/help/owner";
import { permits } from "@/features/identity/permissions";
import { currentIdentity } from "@/features/identity/server/context";
import { OperationalReportPage } from "@/features/reports/operational/components/report-page";

export const metadata: Metadata = { title: "Dashboard" };
export default function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<LoadingState label="Memuat dashboard…" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
/**
 * /dashboard is the post-login landing for every user, so it must never deny access.
 * Users holding dashboard_report.view get the operational counts (authorized again
 * inside the report service); everyone else gets shortcuts to their permitted menus.
 */
async function Content({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const identity = await currentIdentity();
  if (!identity?.actor) redirect("/login");
  if (isHelpAiOwner(identity.session?.user?.username))
    redirect("/pengaturan-ai");
  if (!permits(identity.actor, "view", "dashboard_report"))
    return <BasicDashboard actor={identity.actor} />;
  return <OperationalReportPage kind="dashboard" query={await searchParams} />;
}
